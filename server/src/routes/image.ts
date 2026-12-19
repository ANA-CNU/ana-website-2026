import fs from 'fs';
import { NextFunction, Request, Response, Router } from 'express';
import multer from 'multer'
import randomid from '../Utils/randomid';
import path from 'path';
import { ExpressError } from '../Utils/ExpressError';
import { authJwt } from './auth';
import Image from '../models/Image';
import { TokenUser } from '../types/jwt';
import User, { IUser } from '../models/User';

const router = Router();

const imagesRoot = path.join(__dirname, '../../images');
export const upload = multer({
    storage: multer.memoryStorage(), // 검사를 통과한 파일만 saveImages에서 디스크에 저장함
    limits: { fileSize: 10 * 1024 * 1024, files: 10 },
    fileFilter: (req, file, callback) => {
        const allowed: Array<string> = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
        if (allowed.includes(file.mimetype)) {
            callback(null, true);
        } else {
            callback(new ExpressError(400, '이미지 파일(jpg, jpeg, png, gif, webp)만 업로드 가능합니다.'));
        }
    }
})

// 토큰의 member 값은 옛날 값일 수 있어서 DB 기준으로 확인
export const checkUploader = async (req: Request, res: Response, next: NextFunction) => {
    const tokenUser = req.user as TokenUser;
    const user = await User.findOne({ userid: tokenUser.userid });
    if (!user || (!user.member && !user.admin)) throw new ExpressError(401, '권한이 없습니다.');
    next();
}

export const uploadError = (error: any, req: Request, res: Response, next: NextFunction) => {
    if (!(error instanceof multer.MulterError)) return next(error);
    if (error.code === 'LIMIT_FILE_SIZE') return next(new ExpressError(413, '파일 하나당 10MB 이하만 업로드 가능합니다.'));
    if (error.code === 'LIMIT_FILE_COUNT') return next(new ExpressError(400, '사진이 너무 많습니다. 10장 이하로 보내십쇼'));
    next(new ExpressError(400, '잘못된 업로드 요청입니다.'));
}

// 파일 앞부분 바이트로 실제 형식을 확인해서 저장할 확장자를 반환
const getImageExt = (buffer: Buffer): string | null => {
    if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))) return '.png';
    if (buffer.subarray(0, 3).equals(Buffer.from([0xFF, 0xD8, 0xFF]))) return '.jpg';
    if (['GIF87a', 'GIF89a'].includes(buffer.toString('latin1', 0, 6))) return '.gif';
    if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') return '.webp';
    return null;
}

export const saveImages = async (req: Request, res: Response, next: NextFunction) => {
    const files = req.file ? [req.file] : (req.files || []) as Express.Multer.File[];
    const exts = files.map(e => getImageExt(e.buffer));
    if (exts.includes(null)) throw new ExpressError(400, '이미지 파일(jpg, jpeg, png, gif, webp)만 업로드 가능합니다.');

    const savedPaths: string[] = [];
    try {
        for (let i = 0; i < files.length; i++) {
            files[i].filename = `${randomid()}${exts[i]}`;
            const savePath = path.join(imagesRoot, files[i].filename);
            savedPaths.push(savePath);
            await fs.promises.writeFile(savePath, files[i].buffer);
        }
    } catch (error) {
        await Promise.all(savedPaths.map(e => fs.promises.rm(e, { force: true })));
        throw error;
    }
    next();
}

router.post('/', authJwt, checkUploader, upload.single('image'), saveImages, async (req, res) => {
    if (!req.file) throw new ExpressError(500, '이거 왜 오류나냐;;');
    const tokenUser = req.user as TokenUser;
    const user = await User.findOne({ userid: tokenUser.userid }) as IUser;
    const image = new Image({
        name: req.file.filename,
        user: user
    });
    await image.save();

    res.json({ success: true, image: image });
})

router.use(uploadError);



export default router;
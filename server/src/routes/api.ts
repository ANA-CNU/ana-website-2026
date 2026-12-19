import fs from 'fs';
import path from 'path';
import express, { Router } from 'express';
const router = Router();

import authRouter from './auth';
import imageRouter from './image';
import boardRouter from './board';
import galleryRouter from './gallery';
import siteConfigRouter from './siteConfig';
import { ExpressError } from '../Utils/ExpressError';


router.use('/auth', authRouter);
router.use('/image', imageRouter);
router.use('/board', boardRouter);
router.use('/gallery', galleryRouter);
router.use('/siteConfig', siteConfigRouter);

const imagesRoot = path.join(__dirname, '../../images');
try {
	fs.readdirSync(imagesRoot);
} catch(err) {
	console.error('images 폴더가 없습니다. 폴더를 생성합니다.');
    fs.mkdirSync(imagesRoot); 
}
router.use('/images', (req, res, next) => {
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    if (!/\.(png|jpe?g|gif|webp)$/i.test(req.path)) throw new ExpressError(404, '이미지를 찾을 수 없습니다.');
    next();
}, express.static(imagesRoot));


export default router;
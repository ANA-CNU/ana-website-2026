import React, { useEffect, useState } from 'react';
import api from '../../lib/axios';
import { Link, useSearchParams } from 'react-router';
import { useAuthStore } from '../../store/useAuthStore';

interface Author {
    _id?: string;
    name: string;
    userid?: string;
}

interface Post {
    urlid: string;
    title: string;
    category: string;
    author: Author;
    createdAt: string;
}

interface BoardListResponse {
    success: boolean;
    posts: Post[];
    totalPage: number;
}

interface CnuNotice {
    id: string;
    title: string;
    writer: string;
    created_at: string;
}

interface CnuNoticeResponse {
    success: boolean;
    posts: CnuNotice[];
    totalPage: number;
}

interface BoardListProps {
    category: 'notice' | 'free' | 'algorithm' | 'cnunotice';
}

const BoardList: React.FC<BoardListProps> = ({ category }) => {
    const [posts, setPosts] = useState<Post[]>([]);
    const [totalPage, setTotalPage] = useState(0);
    const [loading, setLoading] = useState(true);
    const [searchParams] = useSearchParams();
    const page = Number(searchParams.get('page')) || 1;
    const { user } = useAuthStore();

    useEffect(() => {
        const fetchPosts = async () => {
            try {
                let res;
                if (category === 'cnunotice') {
                    res = await api.get<CnuNoticeResponse>('/api/board/posts/cnunotice', {
                        params: { page: page }
                    });

                    setPosts(res.data.posts.map((e) => ({
                        urlid: e.id,
                        title: e.title,
                        createdAt: e.created_at,
                        category: 'cnunotice',
                        author: { name: e.writer }
                    })));
                } else {
                    res = await api.get<BoardListResponse>('/api/board/posts', {
                        params: { category, page: page }
                    });

                    setPosts(res.data.posts);
                }
                setTotalPage(res.data.totalPage);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchPosts();
    }, [category, page]);

    const categoryName = {
        'notice': '공지사항',
        'free': '자유게시판',
        'algorithm': '알고리즘 꿀팁',
        'cnunotice': '학과 공지'
    }[category];

    return (
        <div className="container mx-auto max-w-4xl px-4 py-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-gray-800">{categoryName}</h1>
                {user && (
                    (user.admin || (user.member && (category === 'free' || category === 'algorithm'))) && category !== 'cnunotice'
                ) && (
                        <Link to={`/board/write?category=${category}`} className="btn btn-primary btn-sm">글쓰기</Link>
                    )}
            </div>

            <div className="overflow-x-auto bg-base-100 shadow-md">
                <table className="table table-fixed w-full">
                    <thead className="bg-base-200">
                        <tr>
                            <th className="w-12 px-2 sm:w-16 sm:px-4 text-center">번호</th>
                            <th>제목</th>
                            <th className="w-20 px-2 sm:w-36 sm:px-4 text-center">작성자</th>
                            <th className="hidden sm:table-cell w-20 text-center">날짜</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            Array.from({ length: 10 }, (_, k) => `tr-skeleton-${k}`).map(e => <tr key={e}>
                                <td colSpan={3}><div className='skeleton h-4 w-full' /></td>
                                <td className="hidden sm:table-cell"><div className='skeleton h-4 w-full' /></td>
                            </tr>)
                        ) : posts.length === 0 ? (
                            <tr>
                                <td colSpan={3} className="text-center py-10">게시글이 없습니다.</td>
                            </tr>
                        ) : (
                            posts.map((post, index) => (
                                <tr key={post.urlid} className="hover">
                                    <td className="px-2 sm:px-4 text-center">{(page - 1) * 20 + index + 1}</td>
                                    <td className="truncate" title={post.title}>
                                        <Link to={category === 'cnunotice' ? `/board/cnunotice/${post.urlid}` : `/board/${post.urlid}`} className="hover:underline font-medium">
                                            {post.title}
                                        </Link>
                                    </td>
                                    <td className="px-2 sm:px-4 text-center opacity-70 truncate" title={post.author.name || '익명'}>{post.author.name || '익명'}</td>
                                    <td className="hidden sm:table-cell text-center opacity-70">{post.createdAt ? new Date(post.createdAt).toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit' }) : ''}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <div className="mt-8 w-full overflow-x-auto pb-4">
                <div className="flex w-max min-w-full justify-center">
                    <div className="join">
                        {Array.from({ length: totalPage }, (_, i) => i + 1).map((p) => (
                            <Link
                                key={p}
                                to={`/board/${category}?page=${p}`}
                                className={`join-item btn ${p === page ? 'btn-active' : ''}`}
                            >
                                {p}
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BoardList;

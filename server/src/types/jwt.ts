export interface TokenUser {
    name: string,
    userid: string,
    admin: boolean,
    member: boolean,
    type?: 'access' | 'refresh' | 'register',
    isnew?: boolean,
    provider?: 'google' | 'github',
    profileid?: string
}
import type {Metadata,Viewport} from 'next';
import './globals.css';
import './auth-motion.css';
import './workspace-surface.css';
export const metadata:Metadata={title:'Biru Notes — Ruang catatanmu',description:'Ruang untuk mencatat, merencanakan, dan menyimpan ide.',manifest:'/manifest.webmanifest',appleWebApp:{capable:true,statusBarStyle:'default',title:'Biru Notes'},icons:{icon:'/brand/favicon.png',apple:'/brand/biru-app-192.png'}};
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#c8eaff'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="id"><body>{children}</body></html>}


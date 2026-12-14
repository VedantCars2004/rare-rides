import './globals.css';import Navbar from '@/components/Navbar';import {AuthProvider} from '@/components/AuthProvider';
export const metadata={title:'Rare Rides',description:'Spot cars. Collect points. Chase rarity.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><AuthProvider><Navbar/><main className="max-w-5xl mx-auto px-5 py-10">{children}</main></AuthProvider><footer className="max-w-5xl mx-auto p-5 muted text-sm">RARE RIDES • AI estimates rarity, not verified provenance.</footer></body></html>}

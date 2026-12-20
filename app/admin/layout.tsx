import { AdminFrame } from "./workspace-shell"
import "./workspace.css"

export default function AdminLayout({children}:{children:React.ReactNode}){
  return <AdminFrame>{children}</AdminFrame>
}

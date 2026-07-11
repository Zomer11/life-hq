import { Outlet } from 'react-router-dom'
import WealthNav from './WealthNav'

export default function WealthLayout() {
  return (
    <div>
      <WealthNav />
      <Outlet />
    </div>
  )
}

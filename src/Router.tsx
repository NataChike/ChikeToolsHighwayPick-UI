import {
    Routes,
    Route,
} from 'react-router-dom'
import Home from './pages/home/Home'
import Updates from './pages/updates/Updates'



export default function Router() {

    return (
        <Routes>
            <Route
                path="/"
                element={<Home />}
            />
            <Route
                path="/updates"
                element={<Updates />}
            />
        </Routes>
    )
}

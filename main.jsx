import {createRoot} from 'react-dom/client';import App from './App.jsx';import Verify from './Verify.jsx';import './index.css';
const q=new URLSearchParams(location.search),code=q.get('verify');
createRoot(document.getElementById('root')).render(code?<Verify code={code} seat={q.get('seat')||''}/>:<App/>);

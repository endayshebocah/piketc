import React from 'react';
import ReactDOM from 'react-dom/client';

// Komponen placeholder agar pratinjau dapat dikompilasi secara mandiri
// Saat menyusun proyek di komputer Anda, ganti bagian ini dengan:
// import App from './App.jsx';
// import './index.css';
const App = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6 font-sans text-center">
    <div className="max-w-md bg-white p-6 rounded-2xl shadow-md border border-slate-200">
      <h1 className="text-sm font-black uppercase tracking-wider text-slate-800 mb-2">
        React Entry Point (src/main.jsx)
      </h1>
      <p className="text-xs text-slate-500 leading-relaxed">
        File ini berfungsi untuk menghubungkan <b>src/App.jsx</b> dan <b>src/index.css</b> ke dalam <b>index.html</b> saat dijalankan di proyek Vite Anda.
      </p>
    </div>
  </div>
);

// Merender komponen utama App ke dalam elemen #root di index.html
const rootElement = document.getElementById('root');
if (rootElement) {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

export default App;

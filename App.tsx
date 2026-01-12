import React from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import Home from './pages/Home';
import Login from './pages/Login';
import BookSelection from './pages/BookSelection';
import ChapterSelection from './pages/ChapterSelection';
import ReadingView from './pages/ReadingView';
import Favorites from './pages/Favorites';

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/books" element={<BookSelection />} />
          <Route path="/chapters/:abbrev" element={<ChapterSelection />} />
          <Route path="/read/:abbrev/:chapter" element={<ReadingView />} />
          <Route path="/favorites" element={<Favorites />} />
        </Routes>
      </HashRouter>
    </ThemeProvider>
  );
};

export default App;

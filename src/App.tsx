import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { CatalogPage } from './pages/CatalogPage';
import { ChemicalDetailPage } from './pages/ChemicalDetailPage';
import { RestrictedDetailPage } from './pages/RestrictedDetailPage';
import { LabPage } from './pages/LabPage';
import { MatrixPage } from './pages/MatrixPage';
import { TrainingPage } from './pages/TrainingPage';
import { ChemOpsB2BPage } from './pages/ChemOpsB2BPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<CatalogPage />} />
          <Route path="chemops" element={<ChemOpsB2BPage />} />
          <Route path="chemicals/:id" element={<ChemicalDetailPage />} />
          <Route path="restricted/:id" element={<RestrictedDetailPage />} />
          <Route path="lab" element={<LabPage />} />
          <Route path="matrix" element={<MatrixPage />} />
          <Route path="training" element={<TrainingPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;

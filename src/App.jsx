import { QueryClientProvider } from '@tanstack/react-query';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { queryClient } from './api/queryClient';
import GetMissions from './Components/GetMissions/GetMissions';
import GetTicket from './Components/GetTicket/GetTicket';
import GlobalLayout from './Components/Layout/GlobalLayout';

function App() {
  return (
    <Router>
      <QueryClientProvider client={queryClient}>
        <GlobalLayout>
          <Routes>
            <Route path="/" element={<GetMissions />} />
            <Route path="/ticket/:id" element={<GetTicket />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </GlobalLayout>
      </QueryClientProvider>
    </Router>
  );
}

export default App;

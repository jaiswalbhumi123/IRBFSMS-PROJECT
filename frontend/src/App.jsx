import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/auth/Login';
import AdminDashboard from './pages/admin/AdminDashboard';
import AssignTask from './pages/admin/AssignTask';
import SelectWorkArea from './pages/employee/SelectWorkArea';
import ItDashboard from './pages/employee/ItDashboard';
import RecruitmentDashboard from './pages/employee/RecruitmentDashboard';
import CrmDashboard from './pages/employee/CrmDashboard';
import FinancialDashboard from './pages/employee/FinancialDashboard';
import ProtectedRoute from './routes/ProtectedRoute';
import CustomerProtectedRoute from './routes/CustomerProtectedRoute';
import 'bootstrap/dist/css/bootstrap.min.css';
import CandidateProfile from './pages/employee/CandidateProfile';

// Public Customer Portal Pages
import CustomerLogin from './pages/public/CustomerLogin';
import CustomerRegister from './pages/public/CustomerRegister';
import CustomerDashboard from './pages/public/CustomerDashboard';
import ApplyForm from './pages/public/ApplyForm';
import TrackStatus from './pages/public/TrackStatus';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default route */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        
        {/* Staff Authentication */}
        <Route path="/login" element={<Login />} />

        {/* Customer Portal Routes (Public & Customer-Protected) */}
        <Route path="/customer/login" element={<CustomerLogin />} />
        <Route path="/customer/register" element={<CustomerRegister />} />
        <Route path="/customer/track" element={<TrackStatus />} />
        <Route path="/customer/dashboard" element={
          <CustomerProtectedRoute>
            <CustomerDashboard />
          </CustomerProtectedRoute>
        } />
        <Route path="/customer/apply" element={
          <CustomerProtectedRoute>
            <ApplyForm />
          </CustomerProtectedRoute>
        } />
        
        {/* Admin Routes */}
        <Route path="/admin/dashboard" element={
          <ProtectedRoute role="Admin"><AdminDashboard /></ProtectedRoute>
        } />
        <Route path="/admin/assign-task" element={
          <ProtectedRoute role="Admin"><AssignTask /></ProtectedRoute>
        } />

        {/* Employee Routes */}
        <Route path="/employee/select-module" element={
          <ProtectedRoute role="Employee"><SelectWorkArea /></ProtectedRoute>
        } />
        <Route path="/employee/it-dashboard" element={
          <ProtectedRoute role="Employee" module="IT"><ItDashboard /></ProtectedRoute>
        } />
        <Route path="/employee/recruitment-dashboard" element={
          <ProtectedRoute role="Employee" module="Recruitment"><RecruitmentDashboard /></ProtectedRoute>
        } />
        <Route path="/employee/crm-dashboard" element={
          <ProtectedRoute role="Employee" module="Business"><CrmDashboard /></ProtectedRoute>
        } />
        <Route path="/employee/financial-dashboard" element={
          <ProtectedRoute role="Employee" module="Financial"><FinancialDashboard /></ProtectedRoute>
        } />
        <Route path="/employee/candidate/:id" element={
          <ProtectedRoute role="Employee" module="Recruitment"><CandidateProfile /></ProtectedRoute>
        } />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

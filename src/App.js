import DocumentSigningList from "./components/documents/DocumentSigningList";
import "./App.css";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Home from "./pages/Home";
import ComingSoon from "./pages/ComingSoon";
import OtpPage from "./pages/OtpPage";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ProtectedRoute from "./components/ProtectedRoute";
import Unauthorized from "./pages/Unauthorized";

import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminLayout from "./layouts/AdminLayout";
import HRLayout from "./layouts/HRLayout"; // New HR layout with sidebar
import EmployeeLayout from "./layouts/EmployeeLayout";
import HRDashboard from "./pages/hr/HRDashboard";
import ManageEmployees from "./pages/hr/ManageEmployees";
import EmployeeCreate from "./pages/hr/EmployeeCreate";
import ViewReports from "./pages/hr/ViewReports";
import TodayCheckIns from "./pages/hr/TodayCheckIns";
import LeaveReports from "./pages/hr/LeaveReports";
import ThankYouPage from "./pages/ThankYouPage";
import Candidates from "./pages/hr/Candidates/Candidates";
import CandidateDetail from "./pages/hr/Candidates/CandidateDetail";
import EmployeeDetail from "./pages/hr/Employees/EmployeeDetail";
import EmployeeCredentials from "./pages/hr/EmployeeCredentials";
import EmployeeDashboard from "./pages/employee/EmployeeDashboard";
import EmployeeForgotPassword from "./pages/EmployeeForgotPassword";
import AdminSettings from "./pages/admin/AdminSettings";
import ManageHR from "./pages/admin/ManageHR";
import Departments from "./pages/admin/Departments";
import EmployeeAccessControl from "./pages/admin/EmployeeAccessControl";
import EmployeeModuleAccess from "./pages/admin/EmployeeModuleAccess";
import AuditLogs from "./pages/admin/AuditLogs";
import SystemAllotments from "./pages/SystemAllotments";
import EmployeeSettings from "./pages/employee/EmployeeSettings";
import EmployeeSavedCredentials from "./pages/employee/EmployeeSavedCredentials";
import EmployeeDocuments from "./pages/employee/EmployeeDocuments";
import HRMyDocuments from "./pages/hr/HRMyDocuments";
import EmployeeLeaveCalendar from "./pages/employee/EmployeeLeaveCalendar";
import Notifications from "./pages/Notifications";
import McpDataAssistant from "./pages/McpDataAssistant";

function App() {
  return (
    <Router>
      <Routes>
        {/* Landing Page */}
        <Route path="/" element={<Home />} />

        {/* Public QR form page */}
        <Route path="/form" element={<ComingSoon />} />
        <Route path="/form/:qrId" element={<ComingSoon />} />

        {/* OTP verification page */}
        <Route path="/otp" element={<OtpPage />} />
        <Route path="/thankyou" element={<ThankYouPage />} />

        {/* Auth pages */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/employee/forgot-password" element={<EmployeeForgotPassword />} />

        {/* Protected Admin Dashboard */}
        <Route
          path="/admin/*"
          element={
            <ProtectedRoute allowedRoles={["superadmin"]}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="hrs" element={<ManageHR />} />
          <Route path="departments" element={<Departments />} />
          <Route path="employees" element={<ManageEmployees />} />
          <Route path="employee-documents" element={<ProtectedRoute allowedRoles={["hr", "superadmin"]}><DocumentSigningList managed /></ProtectedRoute>} />
          <Route path="employees/new" element={<EmployeeCreate />} />
          <Route path="employees/:employeeId/edit" element={<EmployeeCreate />} />
          <Route path="employees/:employeeId" element={<EmployeeDetail />} />
          <Route path="candidates" element={<Candidates />} />
          <Route path="candidates/:candidateId" element={<CandidateDetail />} />
          <Route path="reports" element={<ViewReports />} />
          <Route path="today-checkins" element={<TodayCheckIns />} />
          <Route path="leave-reports" element={<LeaveReports />} />
          <Route path="credentials" element={<EmployeeCredentials />} />
          <Route path="roles-access" element={<EmployeeAccessControl />} />
          <Route path="employee-module-access" element={<EmployeeModuleAccess />} />
          <Route path="audit-logs" element={<AuditLogs />} />
          <Route path="system-allotments" element={<SystemAllotments />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="data-assistant" element={<McpDataAssistant />} />
          <Route path="leave-settings" element={<Navigate to="/admin/settings?tab=leave" replace />} />
          <Route path="notifications" element={<Notifications />} />
        </Route>

        {/* Protected HR routes using HRLayout */}
        <Route
          path="/hr/*"
          element={
            <ProtectedRoute allowedRoles={["hr", "teamlead", "project_coordinator"]}>
              <HRLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" />} />
          <Route path="dashboard" element={<HRDashboard />} />
          <Route path="employees" element={<ManageEmployees />} />
          <Route path="employee-documents" element={<ProtectedRoute allowedRoles={["hr", "superadmin"]}><DocumentSigningList managed /></ProtectedRoute>} />
          <Route path="my-documents" element={<HRMyDocuments />} />
          <Route path="employees/list" element={<ManageEmployees />} />
          <Route path="employees/new" element={<EmployeeCreate />} />
          <Route path="employees/:employeeId/edit" element={<EmployeeCreate />} />
          <Route path="employees/:employeeId" element={<EmployeeDetail />} />
          <Route path="attendance" element={<EmployeeDashboard section="attendance" />} />
          <Route path="leave-calendar" element={<EmployeeLeaveCalendar />} />
          <Route path="tasks" element={<Navigate to="dashboard" replace />} />
          <Route path="task-sheet" element={<Navigate to="dashboard" replace />} />
          <Route path="bugs" element={<Navigate to="dashboard" replace />} />
          <Route path="reports" element={<ViewReports />} />
          <Route path="today-checkins" element={<TodayCheckIns />} />
          <Route path="leave-reports" element={<LeaveReports />} />
          <Route path="credentials" element={<EmployeeCredentials />} />
          <Route path="manage-tl" element={<EmployeeAccessControl />} />
          <Route path="system-allotments" element={<SystemAllotments />} />
          <Route path="candidates/list" element={<Candidates />} />
          <Route path="candidates/:candidateId" element={<CandidateDetail />} />
          <Route path="settings" element={<EmployeeSettings />} />
          <Route path="data-assistant" element={<McpDataAssistant />} />
          <Route path="profile" element={<EmployeeSettings requireProfileAccess />} />
          <Route path="documents" element={<Navigate to="settings" replace />} />
          <Route path="notifications" element={<Notifications />} />
        </Route>

        <Route
          path="/employee/*"
          element={
            <ProtectedRoute allowedRoles={["employee", "teamlead", "project_coordinator"]}>
              <EmployeeLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" />} />
          <Route path="dashboard" element={<EmployeeDashboard section="all" />} />
          <Route path="settings" element={<EmployeeSettings />} />
          <Route path="profile" element={<EmployeeSettings requireProfileAccess />} />
          <Route path="documents" element={<EmployeeDocuments />} />
          <Route path="credentials" element={<EmployeeSavedCredentials />} />
          <Route path="attendance" element={<EmployeeDashboard section="attendance" />} />
          <Route path="interviews" element={<EmployeeDashboard section="candidates" />} />
          <Route path="tasks" element={<Navigate to="dashboard" replace />} />
          <Route path="my-system" element={<SystemAllotments selfOnly />} />
          <Route path="system-allotments" element={<SystemAllotments />} />
          <Route path="leaves" element={<EmployeeDashboard section="leaves" />} />
          <Route path="leave-calendar" element={<EmployeeLeaveCalendar />} />
          <Route path="notifications" element={<Notifications />} />
          {/* Always use an absolute path for invalid deep employee URLs. A relative
              redirect here would append `dashboard` repeatedly to the current URL. */}
          <Route path="*" element={<Navigate to="/employee/dashboard" replace />} />
        </Route>

        {/* Unauthorized route */}
        <Route path="/unauthorized" element={<Unauthorized />} />
      </Routes>
    </Router>
  );
}

export default App;

import { createContext, useContext, useState, useCallback } from 'react';

const AuthContext = createContext(null);

const safeParse = (raw) => {
  try {
    return raw && raw !== 'undefined' ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/**
 * Centralized authentication provider:
 * - Staff sessions (Admin / Employee) are isolated per browser tab via sessionStorage.
 * - Customer Portal sessions persist across tabs via localStorage.
 */
export function AuthProvider({ children }) {
  const [staffUser, setStaffUser] = useState(() => safeParse(sessionStorage.getItem('user')));
  const [staffToken, setStaffToken] = useState(() => sessionStorage.getItem('token'));
  const [sessionId, setSessionId] = useState(() => sessionStorage.getItem('sessionId'));

  const [customerUser, setCustomerUser] = useState(() => safeParse(localStorage.getItem('customerUser')));
  const [customerToken, setCustomerToken] = useState(() => localStorage.getItem('customerToken'));

  const loginStaff = useCallback((token, user, newSessionId) => {
    sessionStorage.setItem('token', token);
    sessionStorage.setItem('user', JSON.stringify(user));
    if (newSessionId !== undefined && newSessionId !== null) {
      sessionStorage.setItem('sessionId', String(newSessionId));
      setSessionId(String(newSessionId));
    }
    setStaffToken(token);
    setStaffUser(user);
  }, []);

  const updateStaffModule = useCallback((moduleName) => {
    setStaffUser((prev) => {
      const updated = { ...(prev || safeParse(sessionStorage.getItem('user')) || {}), module: moduleName };
      sessionStorage.setItem('user', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const logoutStaff = useCallback(() => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('sessionId');
    setStaffToken(null);
    setStaffUser(null);
    setSessionId(null);
  }, []);

  const loginCustomer = useCallback((token, customer) => {
    localStorage.setItem('customerToken', token);
    localStorage.setItem('customerUser', JSON.stringify(customer));
    setCustomerToken(token);
    setCustomerUser(customer);
  }, []);

  const logoutCustomer = useCallback(() => {
    localStorage.removeItem('customerToken');
    localStorage.removeItem('customerUser');
    setCustomerToken(null);
    setCustomerUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        staffUser,
        staffToken,
        sessionId,
        loginStaff,
        updateStaffModule,
        logoutStaff,
        customerUser,
        customerToken,
        loginCustomer,
        logoutCustomer
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/** Hook for consuming centralized staff and customer authentication state. */
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
};

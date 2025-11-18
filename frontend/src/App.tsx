import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import AddProduct from './pages/AddProduct';
import EditProduct from './pages/EditProduct';
import ProductDetails from './pages/ProductDetails';
import ImportProducts from './pages/ImportProducts';
import Sales from './pages/Sales';
import Returns from './pages/Returns';
import ReturnsList from './pages/ReturnsList';
import SalesReports from './pages/SalesReports';
import Customers from './pages/Customers';
import UserManagement from './pages/UserManagement';
import Inventory from './pages/Inventory';
import Reorder from './pages/Reorder';
import InventoryTransactions from './pages/InventoryTransactions';
import SupplierOrders from './pages/SupplierOrders';
import DrugInformation from './pages/DrugInformation';
import ProtectedRoute from './components/ProtectedRoute';
import Header from './components/Header';
import './styles/Auth.css';
import './styles/Header.css';
import './styles/theme.css';
import './styles/Dashboard.css';
import './styles/Products.css';
import './styles/Sales.css';
import './styles/Returns.css';
import './styles/ReturnsList.css';
import './styles/Customers.css';
import './styles/Navbar.css';
import './styles/UserManagement.css';
import './styles/Inventory.css';
import './styles/SalesReports.css';
import './styles/Table.css';
import './styles/OnlinePharmacy.css';
import DrugList from './pages/DrugList';
import OnlinePharmacy from './pages/OnlinePharmacy';
import IranDrugs from './pages/IranDrugs';
import ProductsManagement from './pages/ProductsManagement';
import CategoryManagement from './pages/CategoryManagement';
import Profile from './pages/Profile';

const App = () => {
  return (
    <Router>
      <AuthProvider>
        <Header />
        <main className="main-content">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/profile" element={<ProtectedRoute element={<Profile />} requiredRole={["user","admin"]} />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/add" element={<AddProduct />} />
            <Route path="/products/edit/:id" element={<EditProduct />} />
            <Route path="/products/:id" element={<ProductDetails />} />
            <Route path="/products/import" element={<ImportProducts />} />
            <Route path="/sales" element={<Sales />} />
            <Route path="/sales/reports" element={<SalesReports />} />
            <Route path="/returns" element={<Returns />} />
            <Route path="/returns/history" element={<ReturnsList />} />
            <Route path="/customers" element={<Customers />} />
            <Route
              path="/user-management"
              element={<ProtectedRoute element={<UserManagement />} requiredRole="admin" />}
            />
            <Route path="/drugs" element={<DrugList />} />
            <Route path="/drugs/:id" element={<ProductDetails />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/reorder" element={<Reorder />} />
            <Route path="/inventory-transactions" element={<InventoryTransactions />} />
            <Route path="/supplier-orders" element={<SupplierOrders />} />
            <Route path="/drug-information" element={<DrugInformation />} />
            <Route
              path="/online-pharmacy"
              element={<ProtectedRoute element={<OnlinePharmacy />} requiredRole={["user", "admin"]} />}
            />
            <Route path="/iran-drugs" element={<IranDrugs />} />
            <Route path="/products-management" element={<ProductsManagement />} />
            <Route path="/categories" element={<CategoryManagement />} />
          </Routes>
        </main>
      </AuthProvider>
    </Router>
  );
};

export default App;


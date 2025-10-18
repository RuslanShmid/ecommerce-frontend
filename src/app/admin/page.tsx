'use client';

import { useAuth } from '../../lib/auth';
import { useState } from 'react';
import Link from 'next/link';
import AdminRoute from '../../components/AdminRoute';

export default function AdminPage() {
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<'products' | 'users'>('products');

  return (
    <AdminRoute>
      <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">
                Admin Dashboard
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                href="/dashboard"
                className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
              >
                User Dashboard
              </Link>
              <Link
                href="/products"
                className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
              >
                Products
              </Link>
              <div className="flex items-center space-x-3">
                {user?.avatar && (
                  <img
                    className="h-8 w-8 rounded-full"
                    src={user.avatar}
                    alt={user.name}
                  />
                )}
                <span className="text-sm font-medium text-gray-700">
                  {user?.name} (Admin)
                </span>
              </div>
              <button
                onClick={signOut}
                className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-md text-sm font-medium"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Tab Navigation */}
          <div className="border-b border-gray-200 mb-6">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('products')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'products'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Product Management
              </button>
              <button
                onClick={() => setActiveTab('users')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'users'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                User Management
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="bg-white shadow rounded-lg">
            {activeTab === 'products' && (
              <div className="p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  Product Management
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <Link
                    href="/admin/products"
                    className="bg-blue-50 hover:bg-blue-100 p-4 rounded-lg border border-blue-200 transition-colors"
                  >
                    <h3 className="font-medium text-blue-900">View All Products</h3>
                    <p className="text-sm text-blue-700 mt-1">
                      Browse and manage all products in the system
                    </p>
                  </Link>
                  <Link
                    href="/add-product"
                    className="bg-green-50 hover:bg-green-100 p-4 rounded-lg border border-green-200 transition-colors"
                  >
                    <h3 className="font-medium text-green-900">Add New Product</h3>
                    <p className="text-sm text-green-700 mt-1">
                      Create a new product listing
                    </p>
                  </Link>
                  <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                    <h3 className="font-medium text-yellow-900">Product Analytics</h3>
                    <p className="text-sm text-yellow-700 mt-1">
                      View product performance metrics (Coming Soon)
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'users' && (
              <div className="p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  User Management
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <Link
                    href="/admin/users"
                    className="bg-blue-50 hover:bg-blue-100 p-4 rounded-lg border border-blue-200 transition-colors"
                  >
                    <h3 className="font-medium text-blue-900">View All Users</h3>
                    <p className="text-sm text-blue-700 mt-1">
                      Browse and manage all users in the system
                    </p>
                  </Link>
                  <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                    <h3 className="font-medium text-purple-900">User Analytics</h3>
                    <p className="text-sm text-purple-700 mt-1">
                      View user activity and statistics (Coming Soon)
                    </p>
                  </div>
                  <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                    <h3 className="font-medium text-orange-900">Role Management</h3>
                    <p className="text-sm text-orange-700 mt-1">
                      Manage user roles and permissions (Coming Soon)
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
    </AdminRoute>
  );
}

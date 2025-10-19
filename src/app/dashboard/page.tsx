'use client';

import { useAuth } from '../../lib/auth';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { trpc } from '../../lib/trpc';

const CATEGORIES = [
  'Electronics',
  'Clothing',
  'Art & Crafts',
  'Sports & Outdoors',
  'Books',
  'Beauty & Health',
  'Toys & Games',
  'Automotive',
  'Furniture',
  'Jewelry',
  'Musical Instruments',
  'Office Supplies',
  'Food & Beverages',
  'Other'
];

// Utility functions for URL serialization/deserialization
const serializeFiltersToUrl = (filters: {
  searchTerm: string;
  priceRange: number[];
  selectedCategories: string[];
  stockMin: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  currentPage: number;
  pageSize: number;
}) => {
  const params = new URLSearchParams();
  
  if (filters.searchTerm) params.set('search', filters.searchTerm);
  if (filters.priceRange[0] > 0) params.set('priceMin', filters.priceRange[0].toString());
  if (filters.priceRange[1] < 1000) params.set('priceMax', filters.priceRange[1].toString());
  if (filters.selectedCategories.length > 0) params.set('categories', filters.selectedCategories.join(','));
  if (filters.stockMin) params.set('stockMin', filters.stockMin);
  if (filters.sortBy !== 'createdAt') params.set('sortBy', filters.sortBy);
  if (filters.sortOrder !== 'desc') params.set('sortOrder', filters.sortOrder);
  if (filters.currentPage > 1) params.set('page', filters.currentPage.toString());
  if (filters.pageSize !== 12) params.set('pageSize', filters.pageSize.toString());
  
  return params.toString();
};

const deserializeFiltersFromUrl = (searchParams: URLSearchParams) => {
  return {
    searchTerm: searchParams.get('search') || '',
    priceRange: [
      parseInt(searchParams.get('priceMin') || '0'),
      parseInt(searchParams.get('priceMax') || '1000')
    ],
    selectedCategories: searchParams.get('categories')?.split(',').filter(Boolean) || [],
    stockMin: searchParams.get('stockMin') || '',
    sortBy: searchParams.get('sortBy') || 'createdAt',
    sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc') || 'desc',
    currentPage: parseInt(searchParams.get('page') || '1'),
    pageSize: parseInt(searchParams.get('pageSize') || '12')
  };
};

export default function DashboardPage() {
  const { user, isAuthenticated, isLoading, signOut } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Initialize state from URL parameters
  const urlFilters = deserializeFiltersFromUrl(searchParams);
  
  // State for pagination and filtering
  const [currentPage, setCurrentPage] = useState(urlFilters.currentPage);
  const [pageSize, setPageSize] = useState(urlFilters.pageSize);
  const [sortBy, setSortBy] = useState(urlFilters.sortBy);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>(urlFilters.sortOrder);
  
  // Filter states
  const [searchTerm, setSearchTerm] = useState(urlFilters.searchTerm);
  const [priceRange, setPriceRange] = useState(urlFilters.priceRange);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(urlFilters.selectedCategories);
  const [stockMin, setStockMin] = useState(urlFilters.stockMin);
  
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editing, setEditing] = useState<{
    id: string;
    name: string;
    description: string;
    price: string;
    category: string;
    stock: string;
  } | null>(null);

  // Helper functions
  const updateUrl = useCallback((newFilters: {
    searchTerm: string;
    priceRange: number[];
    selectedCategories: string[];
    stockMin: string;
    sortBy: string;
    sortOrder: 'asc' | 'desc';
    currentPage: number;
    pageSize: number;
  }) => {
    const queryString = serializeFiltersToUrl(newFilters);
    const newUrl = queryString ? `/dashboard?${queryString}` : '/dashboard';
    router.replace(newUrl, { scroll: false });
  }, [router]);

  const toggleCategory = (category: string) => {
    const newCategories = selectedCategories.includes(category) 
      ? selectedCategories.filter(c => c !== category)
      : [...selectedCategories, category];
    
    setSelectedCategories(newCategories);
    updateUrl({
      searchTerm,
      priceRange,
      selectedCategories: newCategories,
      stockMin,
      sortBy,
      sortOrder,
      currentPage: 1, // Reset to page 1 when filters change
      pageSize
    });
  };

  const handlePriceRangeChange = (values: number[]) => {
    setPriceRange(values);
    updateUrl({
      searchTerm,
      priceRange: values,
      selectedCategories,
      stockMin,
      sortBy,
      sortOrder,
      currentPage: 1, // Reset to page 1 when filters change
      pageSize
    });
  };
  
  // Build query parameters
  const queryParams = {
    filters: {
      ...(searchTerm && { name: searchTerm }),
      ...(priceRange[0] > 0 && { priceMin: priceRange[0] }),
      ...(priceRange[1] < 1000 && { priceMax: priceRange[1] }),
      ...(selectedCategories.length > 0 && { categories: selectedCategories }),
      ...(stockMin && { stockMin: parseInt(stockMin) }),
    },
    pagination: {
      page: currentPage,
      limit: pageSize,
      sortBy: sortBy as 'name' | 'price' | 'category' | 'stock' | 'createdAt' | 'updatedAt',
      sortOrder,
    }
  };

  // Move all hooks to the top before any conditional logic
  const { data: myProductsData, isLoading: productsLoading, refetch } = trpc.product.getBySeller.useQuery(
    queryParams,
    { enabled: isAuthenticated } // Only run query when user is authenticated
  );

  const updateMutation = trpc.product.update.useMutation({
    onSuccess: () => {
      setIsEditOpen(false);
      setEditing(null);
      refetch();
    },
    onError: (e) => alert(e.message),
  });

  const deleteMutation = trpc.product.delete.useMutation({
    onSuccess: () => {
      refetch();
    },
    onError: (e) => alert(e.message),
  });

  // Update URL when filters change (with debouncing for search)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      updateUrl({
        searchTerm,
        priceRange,
        selectedCategories,
        stockMin,
        sortBy,
        sortOrder,
        currentPage,
        pageSize
      });
    }, searchTerm ? 500 : 0); // Debounce search input

    return () => clearTimeout(timeoutId);
  }, [searchTerm, priceRange, selectedCategories, stockMin, sortBy, sortOrder, currentPage, pageSize, updateUrl]);

  // Handle URL changes (browser back/forward)
  useEffect(() => {
    const newFilters = deserializeFiltersFromUrl(searchParams);
    setSearchTerm(newFilters.searchTerm);
    setPriceRange(newFilters.priceRange);
    setSelectedCategories(newFilters.selectedCategories);
    setStockMin(newFilters.stockMin);
    setSortBy(newFilters.sortBy);
    setSortOrder(newFilters.sortOrder);
    setCurrentPage(newFilters.currentPage);
    setPageSize(newFilters.pageSize);
  }, [searchParams]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/signin');
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const handleEditOpen = (p: { id: string; name: string; description: string; price: number; category: string; stock: number }) => {
    setEditing({
      id: p.id,
      name: p.name,
      description: p.description,
      price: String(p.price),
      category: p.category,
      stock: String(p.stock),
    });
    setIsEditOpen(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateMutation.mutate({
      id: editing.id,
      name: editing.name,
      description: editing.description,
      price: parseFloat(editing.price),
      category: editing.category,
      stock: parseInt(editing.stock),
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm('Delete this product?')) return;
    deleteMutation.mutate(id);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">
                E-commerce Dashboard
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                {user?.avatar && (
                  <img
                    className="h-8 w-8 rounded-full"
                    src={user.avatar}
                    alt={user.name}
                  />
                )}
                <span className="text-sm font-medium text-gray-700">
                  {user?.name}
                </span>
              </div>
              <Link
                href="/add-product"
                className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-md text-sm font-medium"
              >
                Add Product
              </Link>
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
        <div className="px-4 sm:px-0">
          <div className="bg-white shadow rounded-lg p-6 mb-8">
            <h3 className="text-lg font-medium text-gray-900 mb-4">User Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-gray-700">
              <div><span className="font-medium">Name:</span> {user?.name}</div>
              <div><span className="font-medium">Email:</span> {user?.email}</div>
              <div><span className="font-medium">Role:</span> {user?.role}</div>
            </div>
          </div>

          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900">My Products</h2>
            <Link href="/add-product" className="inline-flex items-center bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-md text-sm font-medium">Add Product</Link>
          </div>

          {/* Filters Section */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Filters & Search</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              {/* Search */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    placeholder="Product name..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setCurrentPage(1); // Reset to page 1 when search changes
                    }}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  />
                </div>
              </div>

              {/* Stock Min */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Min Stock</label>
                <input
                  type="number"
                  placeholder="0"
                  value={stockMin}
                  onChange={(e) => {
                    setStockMin(e.target.value);
                    setCurrentPage(1); // Reset to page 1 when stock filter changes
                  }}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                />
              </div>

              {/* Sort By */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sort By</label>
                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setCurrentPage(1); // Reset to page 1 when sort changes
                  }}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md leading-5 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                >
                  <option value="createdAt">Date Created</option>
                  <option value="name">Name</option>
                  <option value="price">Price</option>
                  <option value="category">Category</option>
                  <option value="stock">Stock</option>
                </select>
              </div>

              {/* Price Range (inline) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Price</label>
                <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                  <span>${priceRange[0].toLocaleString()}</span>
                  <span>${priceRange[1].toLocaleString()}</span>
                </div>
                <div className="relative">
                  <div className="relative h-2 bg-white rounded-lg border border-gray-200">
                    {/* Visual range indicator */}
                    <div 
                      className="absolute h-2 bg-blue-300 rounded-lg top-0"
                      style={{
                        left: `${((priceRange[0] - 0) / (1000 - 0)) * 100}%`,
                        width: `${((priceRange[1] - priceRange[0]) / (1000 - 0)) * 100}%`
                      }}
                    />
                    {/* Min slider */}
                    <input
                      type="range"
                      min="0"
                      max="1000"
                      step="10"
                      value={priceRange[0]}
                      onChange={(e) => {
                        const minVal = parseInt(e.target.value);
                        const maxVal = Math.max(minVal, priceRange[1]);
                        handlePriceRangeChange([minVal, maxVal]);
                      }}
                      className="absolute w-full h-2 bg-transparent appearance-none cursor-pointer range-slider min-slider"
                      style={{ zIndex: priceRange[0] > priceRange[1] - 20 ? 2 : 1 }}
                    />
                    {/* Max slider */}
                    <input
                      type="range"
                      min="0"
                      max="1000"
                      step="10"
                      value={priceRange[1]}
                      onChange={(e) => {
                        const maxVal = parseInt(e.target.value);
                        const minVal = Math.min(maxVal, priceRange[0]);
                        handlePriceRangeChange([minVal, maxVal]);
                      }}
                      className="absolute w-full h-2 bg-transparent appearance-none cursor-pointer range-slider max-slider"
                      style={{ zIndex: priceRange[1] < priceRange[0] + 20 ? 2 : 1 }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Categories */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Categories</label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => toggleCategory(category)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border-2 ${
                      selectedCategories.includes(category)
                        ? 'bg-blue-600 text-white border-blue-600 shadow-md hover:bg-blue-700'
                        : 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
              {selectedCategories.length > 0 && (
                <div className="mt-2">
                  <span className="text-sm text-gray-600">
                    Selected: {selectedCategories.join(', ')}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Sort Order */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Order</label>
                <select
                  value={sortOrder}
                  onChange={(e) => {
                    setSortOrder(e.target.value as 'asc' | 'desc');
                    setCurrentPage(1); // Reset to page 1 when sort order changes
                  }}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md leading-5 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                >
                  <option value="desc">Descending</option>
                  <option value="asc">Ascending</option>
                </select>
              </div>
            </div>

            {/* Clear Filters */}
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => {
                  setSearchTerm('');
                  setPriceRange([0, 1000]);
                  setSelectedCategories([]);
                  setStockMin('');
                  setCurrentPage(1);
                  setSortBy('createdAt');
                  setSortOrder('desc');
                  setPageSize(12);
                  // Clear URL parameters
                  router.replace('/dashboard', { scroll: false });
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
              >
                Clear Filters
              </button>
            </div>
          </div>

          {/* Results Summary */}
          {myProductsData && myProductsData.pagination && (
            <div className="mb-4 flex justify-between items-center">
              <p className="text-sm text-gray-700">
                Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, myProductsData.pagination.total)} of {myProductsData.pagination.total} products
              </p>
              <div className="flex items-center space-x-2">
                <label className="text-sm text-gray-700">Items per page:</label>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    const newPageSize = parseInt(e.target.value);
                    setPageSize(newPageSize);
                    setCurrentPage(1);
                    updateUrl({
                      searchTerm,
                      priceRange,
                      selectedCategories,
                      stockMin,
                      sortBy,
                      sortOrder,
                      currentPage: 1,
                      pageSize: newPageSize
                    });
                  }}
                  className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value={6}>6</option>
                  <option value={12}>12</option>
                  <option value={24}>24</option>
                  <option value={48}>48</option>
                </select>
              </div>
            </div>
          )}

          {productsLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
          ) : myProductsData && myProductsData.products && myProductsData.products.length > 0 ? (
            <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {myProductsData.products.map((p: { id: string; name: string; description: string; price: number; category: string; stock: number; images: string[] }) => (
                <div key={p.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative">
                  {/* Owner indicator */}
                  <div className="absolute top-2 left-2 z-10">
                    <span className="bg-green-500 text-white text-xs font-medium px-2 py-1 rounded-full shadow-sm">
                      This is your product
                    </span>
                  </div>
                  <div className="aspect-w-16 aspect-h-9 bg-gray-100">
                    {p.images && p.images.length > 0 ? (
                      <img
                        src={p.images[0].startsWith('http') ? p.images[0] : `http://localhost:3001${p.images[0]}`}
                        alt={p.name}
                        className="w-full h-48 object-cover"
                      />
                    ) : (
                      <div className="w-full h-48 flex items-center justify-center text-gray-400">No image</div>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between">
                      <h3 className="text-lg font-semibold text-gray-900 line-clamp-1">{p.name}</h3>
                      <span className="ml-2 text-indigo-600 font-bold">${p.price.toFixed(2)}</span>
                    </div>
                    <p className="mt-1 text-sm text-gray-600 line-clamp-2">{p.description}</p>
                    <div className="mt-2 flex items-center justify-between text-sm text-gray-500">
                      <span className="inline-block bg-gray-100 text-gray-800 text-xs px-2 py-0.5 rounded-full">{p.category}</span>
                      <span>Stock: {p.stock}</span>
                    </div>
                    <div className="mt-4 flex items-center gap-2">
                      <Link href={`/products/${p.id}`} className="px-3 py-1.5 text-sm rounded-md border border-gray-300 hover:bg-gray-50">View</Link>
                      <button onClick={() => handleEditOpen(p)} className="px-3 py-1.5 text-sm rounded-md bg-yellow-500 hover:bg-yellow-600 text-white">Edit</button>
                      <button onClick={() => handleDelete(p.id)} disabled={deleteMutation.isPending} className="px-3 py-1.5 text-sm rounded-md bg-red-600 hover:bg-red-700 text-white disabled:opacity-50">Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination Controls */}
            {myProductsData && myProductsData.pagination && myProductsData.pagination?.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-between">
                <div className="flex-1 flex justify-between sm:hidden">
                  <button
                    onClick={() => {
                      const newPage = currentPage - 1;
                      setCurrentPage(newPage);
                      updateUrl({
                        searchTerm,
                        priceRange,
                        selectedCategories,
                        stockMin,
                        sortBy,
                        sortOrder,
                        currentPage: newPage,
                        pageSize
                      });
                    }}
                    disabled={!myProductsData.pagination?.hasPrev}
                    className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => {
                      const newPage = currentPage + 1;
                      setCurrentPage(newPage);
                      updateUrl({
                        searchTerm,
                        priceRange,
                        selectedCategories,
                        stockMin,
                        sortBy,
                        sortOrder,
                        currentPage: newPage,
                        pageSize
                      });
                    }}
                    disabled={!myProductsData.pagination?.hasNext}
                    className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
                
                <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-gray-700">
                      Page <span className="font-medium">{currentPage}</span> of{' '}
                      <span className="font-medium">{myProductsData.pagination?.totalPages}</span>
                    </p>
                  </div>
                  <div>
                    <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                      <button
                        onClick={() => {
                          const newPage = currentPage - 1;
                          setCurrentPage(newPage);
                          updateUrl({
                            searchTerm,
                            priceRange,
                            selectedCategories,
                            stockMin,
                            sortBy,
                            sortOrder,
                            currentPage: newPage,
                            pageSize
                          });
                        }}
                        disabled={!myProductsData.pagination?.hasPrev}
                        className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <span className="sr-only">Previous</span>
                        <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                          <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </button>
                      
                      {/* Page Numbers */}
                      {Array.from({ length: Math.min(5, myProductsData.pagination?.totalPages) }, (_, i) => {
                        const startPage = Math.max(1, currentPage - 2);
                        const pageNum = startPage + i;
                        if (pageNum > myProductsData.pagination?.totalPages) return null;
                        
                        return (
                          <button
                            key={pageNum}
                            onClick={() => {
                              setCurrentPage(pageNum);
                              updateUrl({
                                searchTerm,
                                priceRange,
                                selectedCategories,
                                stockMin,
                                sortBy,
                                sortOrder,
                                currentPage: pageNum,
                                pageSize
                              });
                            }}
                            className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                              pageNum === currentPage
                                ? 'z-10 bg-indigo-50 border-indigo-500 text-indigo-600'
                                : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                      
                      <button
                        onClick={() => {
                          const newPage = currentPage + 1;
                          setCurrentPage(newPage);
                          updateUrl({
                            searchTerm,
                            priceRange,
                            selectedCategories,
                            stockMin,
                            sortBy,
                            sortOrder,
                            currentPage: newPage,
                            pageSize
                          });
                        }}
                        disabled={!myProductsData.pagination?.hasNext}
                        className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <span className="sr-only">Next</span>
                        <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                          <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </nav>
                  </div>
                </div>
              </div>
            )}
          </>
          ) : (
            <div className="text-center py-12 bg-white rounded-lg border border-dashed border-gray-300">
              <h3 className="text-lg font-medium text-gray-900">You haven&apos;t added any products yet</h3>
              <p className="mt-2 text-sm text-gray-600">Create your first product to start selling.</p>
              <div className="mt-4">
                <Link href="/add-product" className="inline-flex items-center px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium">Add Product</Link>
              </div>
            </div>
          )}
        </div>

        {isEditOpen && editing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/40" onClick={() => setIsEditOpen(false)}></div>
            <div className="relative bg-white rounded-lg shadow-xl w-full max-w-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Edit Product</h3>
              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input value={editing.name} onChange={(e) => editing && setEditing({ ...editing, name: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea value={editing.description} onChange={(e) => editing && setEditing({ ...editing, description: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2" rows={4} required />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Price</label>
                    <input type="number" min="0" step="0.01" value={editing.price} onChange={(e) => editing && setEditing({ ...editing, price: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Stock</label>
                    <input type="number" min="0" value={editing.stock} onChange={(e) => editing && setEditing({ ...editing, stock: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                    <input value={editing.category} onChange={(e) => editing && setEditing({ ...editing, category: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2" required />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setIsEditOpen(false)} className="px-4 py-2 rounded-md border border-gray-300 text-sm">Cancel</button>
                  <button type="submit" disabled={updateMutation.isPending} className="px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-sm disabled:opacity-50">{updateMutation.isPending ? 'Saving...' : 'Save Changes'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

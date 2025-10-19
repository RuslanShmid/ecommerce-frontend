'use client';

import { useAuth } from '../../lib/auth';
import { trpc } from '../../lib/trpc';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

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

export default function Products() {
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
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
  
  // Helper functions
  const updateUrl = (newFilters: {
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
    const newUrl = queryString ? `/products?${queryString}` : '/products';
    router.replace(newUrl, { scroll: false });
  };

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
      sortBy: sortBy as any,
      sortOrder,
    }
  };

  const { data: productsData, isLoading: productsLoading, error } = trpc.product.getAll.useQuery(queryParams);
  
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
  }, [searchTerm, priceRange, selectedCategories, stockMin, sortBy, sortOrder, currentPage, pageSize]);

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

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/" className="text-xl font-semibold text-gray-900">
                E-commerce Platform
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              {isAuthenticated && (
                <Link
                  href="/add-product"
                  className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-md text-sm font-medium"
                >
                  Add Product
                </Link>
              )}
              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-md text-sm font-medium"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/signin"
                    className="text-gray-700 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/signup"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-md text-sm font-medium"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">All Products</h1>
          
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
                  router.replace('/products', { scroll: false });
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">
                  Error loading products
                </h3>
                <div className="mt-2 text-sm text-red-700">
                  {error.message}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Results Summary */}
        {productsData && (
          <div className="mb-4 flex justify-between items-center">
            <p className="text-sm text-gray-700">
              Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, productsData.pagination.total)} of {productsData.pagination.total} products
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
        ) : productsData && productsData.products.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {productsData.products.map((product) => (
              <Link key={product.id} href={`/products/${product.id}`} className="block">
                <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow cursor-pointer relative">
                  {/* Owner indicator */}
                  {isAuthenticated && user && product.seller && product.seller.id === user.id && (
                    <div className="absolute top-2 left-2 z-10">
                      <span className="bg-green-500 text-white text-xs font-medium px-2 py-1 rounded-full shadow-sm">
                        This is your product
                      </span>
                    </div>
                  )}
                  <div className="aspect-w-16 aspect-h-9 bg-gray-200">
                    {product.images && product.images.length > 0 ? (
                      <img
                        src={product.images[0].startsWith('http') ? product.images[0] : `http://localhost:3001${product.images[0]}`}
                        alt={product.name}
                        className="w-full h-48 object-cover"
                        onError={(e) => {
                          e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjNmNGY2Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzZiNzI4MCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPk5vIEltYWdlPC90ZXh0Pjwvc3ZnPg==';
                        }}
                      />
                    ) : (
                      <div className="w-full h-48 bg-gray-200 flex items-center justify-center">
                        <svg className="h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                      {product.name}
                    </h3>
                    <p className="text-gray-600 text-sm mb-3 line-clamp-3">
                      {product.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold text-indigo-600">
                        ${product.price.toFixed(2)}
                      </span>
                      <span className="text-sm text-gray-500">
                        Stock: {product.stock}
                      </span>
                    </div>
                    <div className="mt-2">
                      <span className="inline-block bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded-full">
                        {product.category}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
            </div>

            {/* Pagination Controls */}
            {productsData.pagination.totalPages > 1 && (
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
                    disabled={!productsData.pagination.hasPrev}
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
                    disabled={!productsData.pagination.hasNext}
                    className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
                
                <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-gray-700">
                      Page <span className="font-medium">{currentPage}</span> of{' '}
                      <span className="font-medium">{productsData.pagination.totalPages}</span>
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
                        disabled={!productsData.pagination.hasPrev}
                        className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <span className="sr-only">Previous</span>
                        <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                          <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </button>
                      
                      {/* Page Numbers */}
                      {Array.from({ length: Math.min(5, productsData.pagination.totalPages) }, (_, i) => {
                        const startPage = Math.max(1, currentPage - 2);
                        const pageNum = startPage + i;
                        if (pageNum > productsData.pagination.totalPages) return null;
                        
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
                        disabled={!productsData.pagination.hasNext}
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
          <div className="text-center py-12">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">No products found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm || priceRange[0] > 0 || priceRange[1] < 1000 || selectedCategories.length > 0 || stockMin 
                ? 'Try adjusting your filters or search terms.' 
                : 'Be the first to add a product!'}
            </p>
            {isAuthenticated && !searchTerm && priceRange[0] === 0 && priceRange[1] === 1000 && selectedCategories.length === 0 && !stockMin && (
              <div className="mt-6">
                <Link
                  href="/add-product"
                  className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
                  <svg className="-ml-1 mr-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Add Product
                </Link>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

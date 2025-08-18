import React, { useState } from "react";
import axios from "axios";

const UserCart = () => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      const res = await axios.get("http://localhost:5000/fetchHomepageSearchResults", {
        params: { q: query, page: 1 },
      });
      setResults(res.data.products);
    } catch (err) {
      console.error("Search error:", err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto p-6">
      {/* Search input */}
      <form onSubmit={handleSearch} className="flex items-center gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products..."
          className="flex-grow px-4 py-2 border border-gray-100 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-california-400 transition"
        />
        <button
          type="submit"
          className="px-5 py-2 bg-california-700 text-white font-medium rounded-xl shadow-md hover:bg-california-600 focus:outline-none focus:ring-2 focus:ring-california-200 transition"
        >
          Search
        </button>
      </form>

      {/* Loading */}
      {loading && <p className="mt-4 text-gray-500">Searching...</p>}

      {/* Results */}
      <ul className="mt-6 space-y-4">
        {results.map((item) => (
          <li
            key={item.product_id}
            className="p-4 border rounded-xl shadow-sm hover:shadow-md transition"
          >
            <h3 className="text-lg font-semibold text-gray-800">{item.product_name}</h3>
            <p className="text-gray-600 text-sm">{item.description}</p>
          </li>
        ))}
        {!loading && results.length === 0 && query && (
          <p className="text-gray-500 mt-4">No results found.</p>
        )}
      </ul>
    </div>
  );
};

export default UserCart;

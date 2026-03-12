import React, { useEffect, useMemo, useState } from 'react';
import { BrowserRouter as Router, Link, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import './App.css';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';
const PROPERTY_TYPES = ['PG', 'ROOM', 'APARTMENT', 'FLAT', 'VILLA', 'COMMERCIAL'];

const formatPrice = (price) => {
  if (price == null) return 'Price on request';
  const numericPrice = typeof price === 'number' ? price : Number(price);
  return `₹${numericPrice.toLocaleString('en-IN')}`;
};

function AppShell({ children }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <nav className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="text-2xl font-black tracking-tight text-indigo-600">RentPEasy</Link>
          <div className="flex items-center gap-5 text-sm font-medium">
            <Link to="/properties" className="text-slate-700 hover:text-indigo-600">Properties</Link>
            <Link to="/login" className="text-slate-700 hover:text-indigo-600">Login</Link>
            <Link to="/register" className="rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700">Sign Up</Link>
          </div>
        </nav>
      </header>
      {children}
    </div>
  );
}

function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [searchCity, setSearchCity] = useState('Bangalore');
  const navigate = useNavigate();

  useEffect(() => {
    const loadFeatured = async () => {
      try {
        const response = await fetch(`${API_URL}/api/properties/featured`);
        if (!response.ok) throw new Error('Unable to load featured properties');
        const data = await response.json();
        setFeatured(data.slice(0, 6));
      } catch (error) {
        setFeatured([]);
      }
    };

    loadFeatured();
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    navigate(`/properties?city=${encodeURIComponent(searchCity.trim())}`);
  };

  return (
    <AppShell>
      <section className="bg-gradient-to-br from-indigo-700 via-indigo-600 to-cyan-500 px-4 py-20 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.22em] text-indigo-100">Trusted by renters across India</p>
          <h1 className="text-4xl font-black leading-tight sm:text-5xl">Find your next rental without brokerage stress</h1>
          <p className="mx-auto mt-5 max-w-3xl text-base text-indigo-100 sm:text-lg">Discover verified flats, rooms, PGs, villas, and commercial spaces with transparent pricing and owner-verified listings.</p>
          <form onSubmit={handleSearch} className="mx-auto mt-10 flex max-w-3xl flex-col gap-3 rounded-2xl bg-white/95 p-4 shadow-2xl sm:flex-row">
            <input
              value={searchCity}
              onChange={(event) => setSearchCity(event.target.value)}
              placeholder="Search by city (e.g. Bangalore, Mumbai, Pune)"
              className="h-12 flex-1 rounded-xl border border-slate-300 px-4 text-base text-slate-900 outline-none ring-indigo-500 focus:ring-2"
            />
            <button className="h-12 rounded-xl bg-indigo-600 px-6 font-semibold text-white hover:bg-indigo-700">Search Properties</button>
          </form>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-12 text-center sm:grid-cols-4 sm:px-6 lg:px-8">
        {[
          ['12K+', 'Active listings'],
          ['35+', 'Cities'],
          ['98%', 'Verified listings'],
          ['24/7', 'Support'],
        ].map(([value, label]) => (
          <div key={label} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="text-3xl font-black text-indigo-600">{value}</div>
            <div className="mt-1 text-sm text-slate-600">{label}</div>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Featured homes</h2>
          <Link to="/properties" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">Browse all →</Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
              No featured properties yet.
            </div>
          ) : (
            featured.map((property) => <PropertyCard key={property.id} property={property} />)
          )}
        </div>
      </section>
    </AppShell>
  );
}

function PropertyCard({ property }) {
  const coverImage = property.images?.[0] || 'https://images.unsplash.com/photo-1460317442991-0ec209397118?w=1000';

  return (
    <article className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg">
      <img src={coverImage} alt={property.title} className="h-52 w-full object-cover" loading="lazy" />
      <div className="space-y-3 p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          {property.isFeatured && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-800">Featured</span>}
          {property.isVerified && <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800">Verified</span>}
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">{property.type}</span>
        </div>
        <h3 className="line-clamp-1 text-lg font-bold">{property.title}</h3>
        <p className="line-clamp-1 text-sm text-slate-600">{property.locality}, {property.city}</p>
        <p className="text-2xl font-black text-indigo-600">{formatPrice(property.price)}<span className="text-sm font-medium text-slate-500">/{property.priceUnit || 'month'}</span></p>
        <div className="flex flex-wrap gap-3 text-xs text-slate-600">
          <span>🛏️ {property.beds ?? 'N/A'} beds</span>
          <span>🛁 {property.baths ?? 'N/A'} baths</span>
          <span>📐 {property.squareFeet ?? 'N/A'} sqft</span>
        </div>
        <Link to={`/property/${property.id}`} className="block rounded-xl bg-indigo-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-indigo-700">View details</Link>
      </div>
    </article>
  );
}

function PropertiesPage() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  const initialFilters = useMemo(() => {
    const query = new URLSearchParams(location.search);
    return {
      city: query.get('city') || '',
      type: query.get('type') || '',
      minPrice: query.get('minPrice') || '',
      maxPrice: query.get('maxPrice') || '',
    };
  }, [location.search]);

  const [filters, setFilters] = useState(initialFilters);

  useEffect(() => {
    setFilters(initialFilters);
  }, [initialFilters]);

  useEffect(() => {
    const fetchProperties = async () => {
      setLoading(true);
      setError('');

      try {
        const query = new URLSearchParams(location.search);
        const endpoint = `${API_URL}/api/properties${query.toString() ? `?${query.toString()}` : ''}`;
        const response = await fetch(endpoint);
        if (!response.ok) throw new Error('Could not load properties. Please try again.');
        const data = await response.json();
        setProperties(data);
      } catch (fetchError) {
        setError(fetchError.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, [location.search]);

  const handleFilterApply = (event) => {
    event.preventDefault();
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) query.set(key, value);
    });
    navigate(`/properties${query.toString() ? `?${query.toString()}` : ''}`);
  };

  const clearFilters = () => {
    setFilters({ city: '', type: '', minPrice: '', maxPrice: '' });
    navigate('/properties');
  };

  return (
    <AppShell>
      <main className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[300px,1fr] lg:px-8">
        <aside className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 lg:sticky lg:top-24 lg:h-fit">
          <h2 className="mb-4 text-lg font-bold">Filters</h2>
          <form className="space-y-4" onSubmit={handleFilterApply}>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">City</label>
              <input
                value={filters.city}
                onChange={(event) => setFilters((prev) => ({ ...prev, city: event.target.value }))}
                placeholder="Bangalore"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none ring-indigo-500 focus:ring-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Property type</label>
              <select
                value={filters.type}
                onChange={(event) => setFilters((prev) => ({ ...prev, type: event.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none ring-indigo-500 focus:ring-2"
              >
                <option value="">All types</option>
                {PROPERTY_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Min ₹</label>
                <input
                  type="number"
                  min="0"
                  value={filters.minPrice}
                  onChange={(event) => setFilters((prev) => ({ ...prev, minPrice: event.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none ring-indigo-500 focus:ring-2"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Max ₹</label>
                <input
                  type="number"
                  min="0"
                  value={filters.maxPrice}
                  onChange={(event) => setFilters((prev) => ({ ...prev, maxPrice: event.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none ring-indigo-500 focus:ring-2"
                />
              </div>
            </div>

            <button type="submit" className="w-full rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Apply filters</button>
            <button type="button" onClick={clearFilters} className="w-full rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Reset</button>
          </form>
        </aside>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h1 className="text-2xl font-bold">Properties</h1>
            {!loading && !error && <span className="text-sm text-slate-500">{properties.length} results</span>}
          </div>

          {loading && <div className="rounded-2xl bg-white p-8 text-slate-500 shadow-sm ring-1 ring-slate-200">Loading properties…</div>}
          {!loading && error && <div className="rounded-2xl bg-rose-50 p-8 text-rose-700 shadow-sm ring-1 ring-rose-200">{error}</div>}
          {!loading && !error && properties.length === 0 && (
            <div className="rounded-2xl bg-white p-10 text-center text-slate-500 shadow-sm ring-1 ring-slate-200">No properties match your current filters.</div>
          )}

          {!loading && !error && properties.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {properties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}
        </section>
      </main>
    </AppShell>
  );
}

function PropertyDetailsPage() {
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { id } = useParams();

  useEffect(() => {
    const fetchProperty = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`${API_URL}/api/properties/${id}`);
        if (!response.ok) throw new Error('Property not found');
        const data = await response.json();
        setProperty(data);
      } catch (fetchError) {
        setError(fetchError.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProperty();
  }, [id]);

  return (
    <AppShell>
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link to="/properties" className="mb-4 inline-block text-sm font-semibold text-indigo-600 hover:text-indigo-700">← Back to properties</Link>

        {loading && <div className="rounded-2xl bg-white p-8 text-slate-500 shadow-sm ring-1 ring-slate-200">Loading property details…</div>}
        {!loading && error && <div className="rounded-2xl bg-rose-50 p-8 text-rose-700 shadow-sm ring-1 ring-rose-200">{error}</div>}

        {!loading && !error && property && (
          <div className="space-y-6">
            <div className="grid gap-4 lg:grid-cols-[2fr,1fr]">
              <img
                src={property.images?.[0] || 'https://images.unsplash.com/photo-1460317442991-0ec209397118?w=1600'}
                alt={property.title}
                className="h-80 w-full rounded-2xl object-cover shadow-sm ring-1 ring-slate-200 lg:h-[420px]"
              />
              <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
                <div className="mb-2 flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">{property.type}</span>
                  {property.isVerified && <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800">Verified</span>}
                  {property.isFeatured && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-800">Featured</span>}
                </div>
                <h1 className="text-2xl font-black">{property.title}</h1>
                <p className="mt-1 text-sm text-slate-600">{property.locality}, {property.city}</p>
                <p className="mt-4 text-3xl font-black text-indigo-600">{formatPrice(property.price)}<span className="text-base font-medium text-slate-500">/{property.priceUnit || 'month'}</span></p>

                <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-slate-100 p-3"><div className="text-slate-500">Beds</div><div className="font-bold">{property.beds ?? 'N/A'}</div></div>
                  <div className="rounded-xl bg-slate-100 p-3"><div className="text-slate-500">Baths</div><div className="font-bold">{property.baths ?? 'N/A'}</div></div>
                  <div className="rounded-xl bg-slate-100 p-3"><div className="text-slate-500">Area</div><div className="font-bold">{property.squareFeet ?? 'N/A'} sqft</div></div>
                  <div className="rounded-xl bg-slate-100 p-3"><div className="text-slate-500">Status</div><div className="font-bold">{property.status}</div></div>
                </div>

                {property.contactNumber && (
                  <a href={`tel:${property.contactNumber}`} className="mt-5 block rounded-xl bg-indigo-600 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-indigo-700">Call owner</a>
                )}
              </div>
            </div>

            <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
              <h2 className="text-xl font-bold">About this property</h2>
              <p className="mt-3 leading-relaxed text-slate-700">{property.description || 'No description provided.'}</p>
            </section>

            {property.amenities?.length > 0 && (
              <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
                <h2 className="text-xl font-bold">Amenities</h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {property.amenities.map((amenity) => (
                    <span key={amenity} className="rounded-full bg-indigo-50 px-3 py-1 text-sm text-indigo-700 ring-1 ring-indigo-100">{amenity}</span>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>
    </AppShell>
  );
}

function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) throw new Error('Login failed');

      const data = await response.json();
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate('/');
    } catch (loginError) {
      setError('Invalid username or password');
    }
  };

  return (
    <AppShell>
      <div className="flex min-h-[80vh] items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-6 text-center text-2xl font-black">Login</h2>
          {error && <div className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Username" className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none ring-indigo-500 focus:ring-2" required />
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none ring-indigo-500 focus:ring-2" required />
            <button className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700">Login</button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}

function RegisterPage() {
  const [formData, setFormData] = useState({ username: '', email: '', password: '', fullName: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Registration failed');
      }

      setSuccess(true);
      setTimeout(() => navigate('/login'), 1500);
    } catch (registerError) {
      setError(registerError.message);
    }
  };

  return (
    <AppShell>
      <div className="flex min-h-[80vh] items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-6 text-center text-2xl font-black">Create account</h2>
          {error && <div className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
          {success && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">Registration successful. Redirecting…</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <input name="fullName" value={formData.fullName} onChange={(event) => setFormData((prev) => ({ ...prev, fullName: event.target.value }))} placeholder="Full name" className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none ring-indigo-500 focus:ring-2" required />
            <input name="username" value={formData.username} onChange={(event) => setFormData((prev) => ({ ...prev, username: event.target.value }))} placeholder="Username" className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none ring-indigo-500 focus:ring-2" required />
            <input name="email" type="email" value={formData.email} onChange={(event) => setFormData((prev) => ({ ...prev, email: event.target.value }))} placeholder="Email" className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none ring-indigo-500 focus:ring-2" required />
            <input name="password" type="password" value={formData.password} onChange={(event) => setFormData((prev) => ({ ...prev, password: event.target.value }))} placeholder="Password" minLength="6" className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none ring-indigo-500 focus:ring-2" required />
            <button className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700">Create account</button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/properties" element={<PropertiesPage />} />
        <Route path="/property/:id" element={<PropertyDetailsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Routes>
    </Router>
  );
}

export default App;

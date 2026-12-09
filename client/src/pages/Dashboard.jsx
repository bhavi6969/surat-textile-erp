import { useEffect, useState } from 'react';
import { AlertTriangle, FileDown, LogOut, Package, PlusCircle, ShoppingCart } from 'lucide-react';
import API from '../api';

export default function Dashboard({ user, onLogout }) {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [alertBanner, setAlertBanner] = useState([]);

  // New Fabric Form State
  const [fabric, setFabric] = useState({
    fabricName: '',
    designCode: '',
    metersAvailable: '',
    pricePerMeter: '',
    lowStockLimit: 100,
    supplierName: '',
  });

  // New Order Form State
  const [orderForm, setOrderForm] = useState({
    partyName: '',
    gstNo: '',
    productId: '',
    metersOrdered: '',
  });

  const fetchData = async () => {
    try {
      const [prodRes, ordRes] = await Promise.all([API.get('/products'), API.get('/orders')]);
      setProducts(prodRes.data);
      setOrders(ordRes.data);
      if (prodRes.data.length > 0 && !orderForm.productId) {
        setOrderForm((prev) => ({ ...prev, productId: prodRes.data[0]._id }));
      }
    } catch (err) {
      console.error('Fetch error:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddFabric = async (e) => {
    e.preventDefault();
    try {
      await API.post('/products', {
        ...fabric,
        metersAvailable: Number(fabric.metersAvailable),
        pricePerMeter: Number(fabric.pricePerMeter),
        lowStockLimit: Number(fabric.lowStockLimit),
      });
      setFabric({ fabricName: '', designCode: '', metersAvailable: '', pricePerMeter: '', lowStockLimit: 100, supplierName: '' });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error adding fabric');
    }
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    try {
      const { data } = await API.post('/orders', {
        partyName: orderForm.partyName,
        gstNo: orderForm.gstNo,
        items: [{ productId: orderForm.productId, metersOrdered: Number(orderForm.metersOrdered) }],
      });
      if (data.lowStockAlerts?.length > 0) {
        setAlertBanner(data.lowStockAlerts);
      }
      setOrderForm((prev) => ({ ...prev, partyName: '', gstNo: '', metersOrdered: '' }));
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Order failed');
    }
  };

  const handleDownloadPDF = async (orderId, challanNumber) => {
    try {
      const response = await API.get(`/orders/${orderId}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${challanNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert('PDF download failed');
    }
  };

  const lowStockCount = products.filter((p) => p.metersAvailable <= p.lowStockLimit).length;
  const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Top Navbar */}
      <header className="bg-slate-900 text-white px-6 py-4 flex justify-between items-center shadow">
        <div>
          <h1 className="text-xl font-bold text-emerald-400">{user.companyName || 'Surat Textile ERP'}</h1>
          <p className="text-xs text-slate-400">Logged in as {user.name} ({user.role})</p>
        </div>
        <button
          onClick={onLogout}
          className="flex items-center gap-2 bg-slate-800 hover:bg-red-600 px-3 py-1.5 rounded-lg text-sm transition"
        >
          <LogOut size={16} /> Logout
        </button>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Low Stock Alert Banner */}
        {alertBanner.length > 0 && (
          <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-lg flex justify-between items-center">
            <div className="flex items-center gap-3">
              <AlertTriangle className="text-amber-600" />
              <div className="text-sm text-amber-900">
                <strong>Low Stock Alert Triggered:</strong>{' '}
                {alertBanner.map((a) => `${a.fabricName} (${a.designCode}: ${a.remainingMeters}m left)`).join(', ')}
              </div>
            </div>
            <button onClick={() => setAlertBanner([])} className="text-xs text-amber-700 underline">Dismiss</button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500">Total Fabric Designs</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{products.length}</p>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500">Low-Stock Alerts</p>
            <p className={`text-2xl font-bold mt-1 ${lowStockCount > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
              {lowStockCount} Fabrics
            </p>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500">Total B2B Billing</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">₹{totalRevenue.toLocaleString('en-IN')}</p>
          </div>
        </div>

        {/* Forms Row: Add Fabric & Create Order */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Add Fabric Form */}
          <form onSubmit={handleAddFabric} className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-3">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <PlusCircle size={18} className="text-emerald-600" /> Add Grey / Finished Fabric
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <input placeholder="Fabric Name (e.g. 60gm Georgette)" required value={fabric.fabricName}
                onChange={(e) => setFabric({ ...fabric, fabricName: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
              <input placeholder="Design Code (e.g. SRT-105)" required value={fabric.designCode}
                onChange={(e) => setFabric({ ...fabric, designCode: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
              <input type="number" placeholder="Available Meters" required value={fabric.metersAvailable}
                onChange={(e) => setFabric({ ...fabric, metersAvailable: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
              <input type="number" placeholder="Rate / Meter (₹)" required value={fabric.pricePerMeter}
                onChange={(e) => setFabric({ ...fabric, pricePerMeter: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
              <input type="number" placeholder="Low Stock Limit (m)" required value={fabric.lowStockLimit}
                onChange={(e) => setFabric({ ...fabric, lowStockLimit: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
              <input placeholder="Mill / Supplier Name" value={fabric.supplierName}
                onChange={(e) => setFabric({ ...fabric, supplierName: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
            </div>
            <button type="submit" className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium">
              Save to Inventory
            </button>
          </form>

          {/* Create Order Form */}
          <form onSubmit={handleCreateOrder} className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-3">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <ShoppingCart size={18} className="text-blue-600" /> Create Party Order & Deduct Stock
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <input placeholder="Party / Trader Name" required value={orderForm.partyName}
                onChange={(e) => setOrderForm({ ...orderForm, partyName: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
              <input placeholder="Party GSTIN (Optional)" value={orderForm.gstNo}
                onChange={(e) => setOrderForm({ ...orderForm, gstNo: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
              <select value={orderForm.productId} onChange={(e) => setOrderForm({ ...orderForm, productId: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm bg-white">
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.fabricName} ({p.designCode}) — {p.metersAvailable}m
                  </option>
                ))}
              </select>
              <input type="number" placeholder="Meters Ordered" required value={orderForm.metersOrdered}
                onChange={(e) => setOrderForm({ ...orderForm, metersOrdered: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
            </div>
            <button type="submit" className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium">
              Generate Challan & Deduct Stock
            </button>
          </form>
        </div>

        {/* Live Inventory Table */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2 font-semibold text-slate-800">
            <Package size={18} /> Live Fabric Inventory
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase text-xs">
                <tr>
                  <th className="px-6 py-3">Fabric & Design</th>
                  <th className="px-6 py-3">Supplier</th>
                  <th className="px-6 py-3">Rate / Meter</th>
                  <th className="px-6 py-3">Available Stock</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {products.map((p) => {
                  const isLow = p.metersAvailable <= p.lowStockLimit;
                  return (
                    <tr key={p._id}>
                      <td className="px-6 py-3 font-medium text-slate-900">{p.fabricName} ({p.designCode})</td>
                      <td className="px-6 py-3 text-slate-600">{p.supplierName || '-'}</td>
                      <td className="px-6 py-3">₹{p.pricePerMeter}</td>
                      <td className="px-6 py-3 font-semibold">{p.metersAvailable} m</td>
                      <td className="px-6 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${isLow ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                          {isLow ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Orders & PDF Challan Table */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 font-semibold text-slate-800">
            Recent Delivery Challans & Invoices
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase text-xs">
                <tr>
                  <th className="px-6 py-3">Challan No</th>
                  <th className="px-6 py-3">Party Name</th>
                  <th className="px-6 py-3">Items</th>
                  <th className="px-6 py-3">Total Amount</th>
                  <th className="px-6 py-3">PDF Challan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {orders.map((o) => (
                  <tr key={o._id}>
                    <td className="px-6 py-3 font-mono font-semibold text-blue-700">{o.challanNumber}</td>
                    <td className="px-6 py-3">{o.partyName}</td>
                    <td className="px-6 py-3 text-slate-600">
                      {o.items.map((i) => `${i.fabricName} (${i.metersOrdered}m)`).join(', ')}
                    </td>
                    <td className="px-6 py-3 font-semibold">₹{o.totalAmount.toLocaleString('en-IN')}</td>
                    <td className="px-6 py-3">
                      <button
                        onClick={() => handleDownloadPDF(o._id, o.challanNumber)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-700 text-white rounded-lg text-xs font-medium"
                      >
                        <FileDown size={14} /> Download PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
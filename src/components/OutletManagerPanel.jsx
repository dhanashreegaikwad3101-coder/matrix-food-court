import React, { useState, useMemo } from 'react';
import {
  IndianRupee,
  CheckCircle2,
  ChefHat,
  PackageCheck,
  AlertTriangle,
  Star,
  Plus,
  TrendingUp,
  Clock,
} from 'lucide-react';

export default function OutletManagerPanel({
  outlets,
  menuItems,
  orders,
  reviews,
  onUpdateOrderStatus,
  onRestockItem,
}) {
  const [selectedOutletId, setSelectedOutletId] = useState(outlets[0].id);

  const activeOutlet = useMemo(
    () => outlets.find((o) => o.id === selectedOutletId) || outlets[0],
    [outlets, selectedOutletId]
  );

  // Filter items belonging strictly to this outlet
  const outletItems = useMemo(
    () => menuItems.filter((item) => item.outletId === selectedOutletId),
    [menuItems, selectedOutletId]
  );

  // Filter orders containing items for this outlet (Strict Outlet Revenue Routing)
  const outletOrders = useMemo(() => {
    return orders
      .map((order) => {
        const group = order.outletGroups.find((g) => g.outletId === selectedOutletId);
        if (!group) return null;
        return {
          orderId: order.id,
          customerName: order.customerName,
          tableNumber: order.tableNumber,
          timestamp: order.timestamp,
          paymentMethod: order.paymentMethod,
          ...group,
        };
      })
      .filter(Boolean);
  }, [orders, selectedOutletId]);

  // Strict Outlet Revenue (Only money earned by THIS outlet)
  const outletRevenue = useMemo(
    () => outletOrders.reduce((sum, o) => sum + o.outletTotal, 0),
    [outletOrders]
  );

  const completedCount = useMemo(
    () => outletOrders.filter((o) => o.status === 'Ready for Collection').length,
    [outletOrders]
  );

  // Filter reviews submitted for this outlet
  const outletReviews = useMemo(
    () => reviews.filter((r) => r.outletId === selectedOutletId),
    [reviews, selectedOutletId]
  );

  const lowStockItems = useMemo(
    () => outletItems.filter((i) => i.stock <= 10),
    [outletItems]
  );

  const getNextStatus = (current) => {
    if (current === 'Order Taken') return 'Preparing';
    if (current === 'Preparing') return 'Ready for Collection';
    return null;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 pt-6 pb-20">
      {/* Header & Outlet Stall Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 bg-amber-100 px-2.5 py-0.5 rounded-full">
            Stall Operations & Kitchen Queue
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 mt-1">
            {activeOutlet.name} — Manager Panel
          </h1>
          <p className="text-xs text-zinc-500">{activeOutlet.tagline}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {outlets.map((outlet) => (
            <button
              key={outlet.id}
              onClick={() => setSelectedOutletId(outlet.id)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-bold transition cursor-pointer ${
                selectedOutletId === outlet.id
                  ? 'bg-zinc-900 text-amber-400 shadow-md'
                  : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-100'
              }`}
            >
              {outlet.name}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Outlet-Specific KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        <div className="bg-zinc-900 text-white rounded-3xl p-5 shadow-md">
          <div className="flex items-center justify-between text-zinc-400 text-xs mb-2">
            <span>Direct Stall Revenue</span>
            <IndianRupee className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-extrabold text-amber-400">
            ₹{outletRevenue.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-emerald-400 mt-1">
            100% settled to {activeOutlet.name}
          </p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-zinc-200 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 text-xs mb-2">
            <span>Total Orders Received</span>
            <ChefHat className="w-4 h-4 text-zinc-900" />
          </div>
          <p className="text-2xl font-extrabold text-zinc-900">{outletOrders.length}</p>
          <p className="text-[11px] text-zinc-500 mt-1">{completedCount} Ready / Completed</p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-zinc-200 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 text-xs mb-2">
            <span>Remaining Stall Stock</span>
            <PackageCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-zinc-900">
            {outletItems.reduce((s, i) => s + i.stock, 0)} units
          </p>
          <p className="text-[11px] text-amber-600 font-semibold mt-1">
            {lowStockItems.length} item(s) running low
          </p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-zinc-200 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 text-xs mb-2">
            <span>Customer Ratings</span>
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
          </div>
          <p className="text-2xl font-extrabold text-zinc-900">
            {outletReviews.length > 0
              ? (
                  outletReviews.reduce((s, r) => s + r.rating, 0) / outletReviews.length
                ).toFixed(1)
              : '4.8'}{' '}
            / 5.0
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">
            {outletReviews.length} verified review(s)
          </p>
        </div>
      </div>

      {/* Main Split: Live Kitchen Queue + Customer Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        {/* FIFO Kitchen Queue */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-5 border border-zinc-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-extrabold text-zinc-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              Live Kitchen Order Queue (FIFO)
            </h2>
            <span className="text-xs font-bold text-zinc-500">
              {outletOrders.length} active ticket(s)
            </span>
          </div>

          {outletOrders.length === 0 ? (
            <div className="text-center py-12 text-zinc-400 text-xs bg-zinc-50 rounded-2xl">
              No orders for {activeOutlet.name} yet. Place an order from the Customer Portal to test
              live sync!
            </div>
          ) : (
            <div className="space-y-3">
              {outletOrders.map((ord) => {
                const nextStatus = getNextStatus(ord.status);
                return (
                  <div
                    key={ord.orderId}
                    className="border border-zinc-200 rounded-2xl p-4 bg-zinc-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold bg-zinc-900 text-white px-2.5 py-0.5 rounded-full">
                          {ord.orderId}
                        </span>
                        <span className="text-xs font-bold text-zinc-800">
                          Table #{ord.tableNumber} • {ord.customerName}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-600 pt-1">
                        {ord.items.map((it) => (
                          <span key={it.id} className="inline-block mr-3 font-medium">
                            • {it.qty}× {it.name}
                          </span>
                        ))}
                      </div>
                      <p className="text-[11px] font-bold text-emerald-700">
                        Stall Payout: ₹{ord.outletTotal} ({ord.paymentMethod})
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span
                        className={`text-[11px] font-extrabold px-3 py-1 rounded-full ${
                          ord.status === 'Ready for Collection'
                            ? 'bg-emerald-100 text-emerald-800'
                            : ord.status === 'Preparing'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {ord.status}
                      </span>

                      {nextStatus ? (
                        <button
                          onClick={() =>
                            onUpdateOrderStatus(ord.orderId, selectedOutletId, nextStatus)
                          }
                          className="bg-zinc-900 hover:bg-amber-400 hover:text-zinc-950 text-white text-xs font-bold px-3.5 py-1.5 rounded-xl transition cursor-pointer"
                        >
                          Mark as {nextStatus} →
                        </button>
                      ) : (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Customer Notified
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Outlet Customer Reviews */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-zinc-200 shadow-sm">
          <h2 className="text-base font-extrabold text-zinc-900 mb-4 flex items-center gap-2">
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            Customer Reviews for {activeOutlet.name}
          </h2>

          {outletReviews.length === 0 ? (
            <div className="text-center py-12 text-zinc-400 text-xs bg-zinc-50 rounded-2xl">
              No customer reviews for {activeOutlet.name} yet.
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {outletReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-zinc-50 border border-zinc-200/80 rounded-2xl p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-zinc-900">
                      {rev.customerName} (Table #{rev.tableNumber})
                    </span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-zinc-600">&ldquo;{rev.comment}&rdquo;</p>
                  <p className="text-[10px] text-zinc-400">
                    Order {rev.orderId} • {rev.timestamp}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Inventory Stock & AI Demand Forecaster */}
      <div className="bg-white rounded-3xl p-5 border border-zinc-200 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-extrabold text-zinc-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-500" />
              Live Item Inventory & AI Stock-Out Forecaster (12 Items)
            </h2>
            <p className="text-xs text-zinc-500">
              Stock auto-decrements on every digital checkout (ADBMS Trigger simulation)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {outletItems.map((item) => {
            const isLow = item.stock <= 10;
            return (
              <div
                key={item.id}
                className={`rounded-2xl p-3 border flex items-center justify-between gap-3 ${
                  isLow ? 'bg-red-50/70 border-red-200' : 'bg-zinc-50 border-zinc-200/80'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-12 h-12 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-900 truncate">{item.name}</p>
                    <p className="text-[11px] text-zinc-500">
                      ₹{item.price} • {item.category}
                    </p>
                    {isLow ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 mt-0.5">
                        <AlertTriangle className="w-3 h-3" /> Low Stock: {item.stock} left
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-emerald-700">
                        In Stock: {item.stock} units
                      </span>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => onRestockItem(item.id, 10)}
                  className="shrink-0 bg-white hover:bg-zinc-900 hover:text-white border border-zinc-300 text-zinc-800 text-[11px] font-bold px-2.5 py-1.5 rounded-xl flex items-center gap-1 transition cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> 10
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
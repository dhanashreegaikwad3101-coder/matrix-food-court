import React, { useMemo, useState } from 'react';
import {
  Building2,
  IndianRupee,
  Trophy,
  ReceiptText,
  Star,
  QrCode,
  TrendingUp,
  Users,
  ExternalLink,
} from 'lucide-react';

export default function SuperAdminDashboard({
  outlets,
  orders,
  reviews,
  onJumpToCustomerTable,
}) {
  const [qrTableInput, setQrTableInput] = useState('07');

  // Total Food Court Revenue & GST across all outlets
  const totalRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + o.grandTotal, 0),
    [orders]
  );
  const totalSubtotal = useMemo(
    () => orders.reduce((sum, o) => sum + o.subtotal, 0),
    [orders]
  );

  // Per-Outlet Analytics & Most-Visited Ranking
  const outletAnalytics = useMemo(() => {
    return outlets
      .map((outlet) => {
        let earned = 0;
        let orderCount = 0;
        orders.forEach((ord) => {
          const grp = ord.outletGroups.find((g) => g.outletId === outlet.id);
          if (grp) {
            earned += grp.outletTotal;
            orderCount += 1;
          }
        });
        const totalVisits = outlet.visits + orderCount;
        return {
          ...outlet,
          earned,
          orderCount,
          totalVisits,
        };
      })
      .sort((a, b) => b.totalVisits - a.totalVisits);
  }, [outlets, orders]);

  const maxEarned = useMemo(
    () => Math.max(1, ...outletAnalytics.map((o) => o.earned)),
    [outletAnalytics]
  );

  const formattedQrTable = qrTableInput.padStart(2, '0');
  const qrUrl = `https://matrixfoodcourt.app/scan?table=${formattedQrTable}`;
  const qrImageSrc = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
    qrUrl
  )}`;

  return (
    <div className="max-w-6xl mx-auto px-4 pt-6 pb-20">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-900 bg-amber-400 px-2.5 py-0.5 rounded-full">
            Mall Owner & Master Audit Console
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 mt-1">
            Matrix Food Court — Super Admin
          </h1>
          <p className="text-xs text-zinc-500">
            Consolidated cross-outlet settlements, footfall rankings, reviews & table QR manager
          </p>
        </div>
      </div>

      {/* 4 Master KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        <div className="bg-zinc-950 text-white rounded-3xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-zinc-400 text-xs mb-2">
            <span>Total Court Gross Sales</span>
            <IndianRupee className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-extrabold text-amber-400">
            ₹{totalRevenue.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-zinc-400 mt-1">
            Net Outlet Payouts: ₹{totalSubtotal.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-zinc-200 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 text-xs mb-2">
            <span>Consolidated Orders</span>
            <ReceiptText className="w-4 h-4 text-zinc-900" />
          </div>
          <p className="text-2xl font-extrabold text-zinc-900">{orders.length}</p>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1">
            100% Prepaid Digital (Zero COD)
          </p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-zinc-200 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 text-xs mb-2">
            <span>Most-Visited Outlet</span>
            <Trophy className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-xl font-extrabold text-zinc-900 truncate">
            {outletAnalytics[0]?.name}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">
            {outletAnalytics[0]?.totalVisits} total table scans & orders
          </p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-zinc-200 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 text-xs mb-2">
            <span>Total Diner Reviews</span>
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
          </div>
          <p className="text-2xl font-extrabold text-zinc-900">{reviews.length}</p>
          <p className="text-[11px] text-zinc-500 mt-1">Synced across all 5 stalls</p>
        </div>
      </div>

      {/* Outlet Revenue Split & Most-Visited Leaderboard + Table QR Generator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        {/* Outlet-Wise Revenue & Popularity Leaderboard */}
        <div className="lg:col-span-8 bg-white rounded-3xl p-5 border border-zinc-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-extrabold text-zinc-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-500" />
              Outlet-Wise Revenue Split & Most-Visited Ranking
            </h2>
            <span className="text-xs text-zinc-500">Ranked by Footfall & Orders</span>
          </div>

          <div className="space-y-4">
            {outletAnalytics.map((outlet, index) => {
              const barWidth =
                orders.length === 0
                  ? Math.round((outlet.totalVisits / 360) * 100)
                  : Math.max(12, Math.round((outlet.earned / maxEarned) * 100));

              return (
                <div
                  key={outlet.id}
                  className="bg-zinc-50 border border-zinc-200/80 rounded-2xl p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center ${
                          index === 0
                            ? 'bg-amber-400 text-zinc-950'
                            : 'bg-zinc-900 text-white'
                        }`}
                      >
                        #{index + 1}
                      </span>
                      <div>
                        <p className="text-sm font-extrabold text-zinc-900">{outlet.name}</p>
                        <p className="text-[11px] text-zinc-500 flex items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3 h-3" /> {outlet.totalVisits} visits
                          </span>
                          <span>•</span>
                          <span>{outlet.orderCount} live order(s)</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-extrabold text-emerald-700">
                        ₹{outlet.earned.toLocaleString('en-IN')}
                      </p>
                      <p className="text-[10px] text-zinc-400">Direct Outlet Settlement</p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-2.5 bg-zinc-200 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${barWidth}%`,
                        backgroundColor: outlet.accent,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Table QR Code Generator Card */}
        <div className="lg:col-span-4 bg-zinc-900 text-white rounded-3xl p-5 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold mb-1">
              <QrCode className="w-4 h-4" />
              SMART TABLE-SCAN GENERATOR
            </div>
            <h3 className="text-lg font-extrabold">Generate Table QR</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Create scannable table QR codes for diners in Matrix Food Court.
            </p>

            <div className="mt-4">
              <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                Dining Table Number (01 - 50)
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={qrTableInput}
                onChange={(e) => setQrTableInput(e.target.value || '1')}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-sm font-bold text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="mt-4 bg-white rounded-2xl p-4 flex flex-col items-center text-zinc-900">
              <img
                src={qrImageSrc}
                alt={`Table ${formattedQrTable} QR`}
                className="w-36 h-36 rounded-lg"
              />
              <p className="text-xs font-extrabold mt-2">
                MATRIX FOOD COURT • TABLE #{formattedQrTable}
              </p>
              <p className="text-[10px] text-zinc-500 truncate max-w-full">{qrUrl}</p>
            </div>
          </div>

          <button
            onClick={() => onJumpToCustomerTable(formattedQrTable)}
            className="mt-4 w-full bg-amber-400 hover:bg-amber-300 text-zinc-950 font-extrabold text-xs py-3 rounded-2xl flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Simulate Scanning Table #{formattedQrTable}
          </button>
        </div>
      </div>

      {/* Bottom Split: Master Transaction Audit Ledger + Synced Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Master Transaction Audit Ledger */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-5 border border-zinc-200 shadow-sm">
          <h2 className="text-base font-extrabold text-zinc-900 mb-4 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-zinc-900" />
            Master Cross-Outlet Transaction Audit Log
          </h2>

          {orders.length === 0 ? (
            <div className="text-center py-12 text-zinc-400 text-xs bg-zinc-50 rounded-2xl">
              No digital transactions recorded yet. Place an order as Swati Singh to see live
              multi-outlet payment routing!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 text-zinc-500">
                    <th className="pb-2.5 font-bold">Order ID</th>
                    <th className="pb-2.5 font-bold">Customer / Table</th>
                    <th className="pb-2.5 font-bold">Outlet Routing Breakdown</th>
                    <th className="pb-2.5 font-bold text-right">Total Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="align-top">
                      <td className="py-3 font-extrabold text-zinc-900">{ord.id}</td>
                      <td className="py-3">
                        <p className="font-bold text-zinc-800">{ord.customerName}</p>
                        <p className="text-[11px] text-zinc-500">
                          Table #{ord.tableNumber} • {ord.paymentMethod}
                        </p>
                      </td>
                      <td className="py-3 space-y-1">
                        {ord.outletGroups.map((g) => (
                          <div
                            key={g.outletId}
                            className="text-[11px] bg-zinc-100 px-2 py-0.5 rounded inline-block mr-1.5"
                          >
                            <span className="font-bold">{g.outletName}:</span> ₹{g.outletTotal}
                          </div>
                        ))}
                      </td>
                      <td className="py-3 text-right font-extrabold text-emerald-700">
                        ₹{ord.grandTotal}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* All-Outlet Customer Reviews Feed */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-zinc-200 shadow-sm">
          <h2 className="text-base font-extrabold text-zinc-900 mb-4 flex items-center gap-2">
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            All Customer Reviews (Synced Live)
          </h2>

          {reviews.length === 0 ? (
            <div className="text-center py-12 text-zinc-400 text-xs bg-zinc-50 rounded-2xl">
              No reviews submitted yet. Submit a review after ordering to see it appear here and in
              the Outlet Manager panel!
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-zinc-50 border border-zinc-200 rounded-2xl p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold bg-zinc-900 text-amber-400 px-2 py-0.5 rounded-full">
                      {rev.outletName}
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
                  <p className="text-xs text-zinc-700 font-medium">&ldquo;{rev.comment}&rdquo;</p>
                  <p className="text-[10px] text-zinc-400">
                    By {rev.customerName} (Table #{rev.tableNumber}) • {rev.timestamp}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
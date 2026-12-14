import React, { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Download, CheckCircle2, Volume2, VolumeX, Scissors, X } from 'lucide-react';

export default function PosReceiptModal({ order, onClose }) {
  const [printedLines, setPrintedLines] = useState(0);
  const [isDonePrinting, setIsDonePrinting] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const totalSteps = 14 + order.outletGroups.length * 3 + order.items.length;

  // Synthesize subtle thermal printer stepper-motor click sound
  const playPrinterTick = () => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220 + Math.random() * 60, ctx.currentTime);
      gain.gain.setValueAtTime(0.03, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.045);
    } catch {
      // Ignore if browser blocks autoplay audio
    }
  };

  useEffect(() => {
    setPrintedLines(0);
    setIsDonePrinting(false);

    const interval = setInterval(() => {
      setPrintedLines((prev) => {
        if (prev >= totalSteps) {
          clearInterval(interval);
          setIsDonePrinting(true);
          return totalSteps;
        }
        playPrinterTick();
        return prev + 1;
      });
    }, 110);

    return () => clearInterval(interval);
  }, [order.id]);

  // Generate and download real PDF receipt
  const handleDownloadPdf = () => {
    const doc = new jsPDF({ unit: 'mm', format: [80, 175 + order.items.length * 8] });
    let y = 10;

    doc.setFont('courier', 'bold');
    doc.setFontSize(12);
    doc.text('MATRIX FOOD COURT', 40, y, { align: 'center' });
    y += 5;

    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.text('Smart Table-Scan Digital POS Receipt', 40, y, { align: 'center' });
    y += 4;
    doc.text('----------------------------------------', 40, y, { align: 'center' });
    y += 5;

    doc.text(`Order ID : ${order.id}`, 6, y); y += 4;
    doc.text(`Customer : ${order.customerName}`, 6, y); y += 4;
    doc.text(`Table No : #${order.tableNumber}`, 6, y); y += 4;
    doc.text(`Payment  : ${order.paymentMethod} (PAID)`, 6, y); y += 4;
    doc.text(`Time     : ${order.timestamp}`, 6, y); y += 4;
    doc.text(`Est Prep : ~${order.estimatedMinutes} mins`, 6, y); y += 5;

    doc.text('----------------------------------------', 40, y, { align: 'center' });
    y += 5;

    order.outletGroups.forEach((group) => {
      doc.setFont('courier', 'bold');
      doc.text(`[ ${group.outletName.toUpperCase()} ]`, 6, y);
      y += 4;
      doc.setFont('courier', 'normal');

      group.items.forEach((item) => {
        const line = `${item.qty}x ${item.name.slice(0, 22)}`;
        doc.text(line, 6, y);
        doc.text(`Rs.${item.price * item.qty}`, 74, y, { align: 'right' });
        y += 4;
      });

      doc.setFont('courier', 'bold');
      doc.text(`Outlet Settlement:`, 6, y);
      doc.text(`Rs.${group.outletTotal}`, 74, y, { align: 'right' });
      y += 5;
    });

    doc.setFont('courier', 'normal');
    doc.text('----------------------------------------', 40, y, { align: 'center' });
    y += 5;
    doc.text(`Subtotal:`, 6, y);
    doc.text(`Rs.${order.subtotal}`, 74, y, { align: 'right' });
    y += 4;
    doc.text(`GST (5%):`, 6, y);
    doc.text(`Rs.${order.gst}`, 74, y, { align: 'right' });
    y += 5;

    doc.setFont('courier', 'bold');
    doc.setFontSize(10);
    doc.text(`GRAND TOTAL:`, 6, y);
    doc.text(`Rs.${order.grandTotal}`, 74, y, { align: 'right' });
    y += 7;

    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.text('Funds auto-routed to respective outlets', 40, y, { align: 'center' });
    y += 4;
    doc.text('Thank you for dining at Matrix Food Court!', 40, y, { align: 'center' });

    doc.save(`Matrix_Food_Court_${order.id}.pdf`);
  };

  const progressPercent = Math.min(100, Math.round((printedLines / totalSteps) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-md flex flex-col items-center">
        {/* Top Controls */}
        <div className="w-full flex items-center justify-between text-white mb-2 px-2">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="flex items-center gap-1.5 text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full transition"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-amber-400" /> : <VolumeX className="w-3.5 h-3.5 text-zinc-400" />}
            {soundEnabled ? 'Printer Sound On' : 'Muted'}
          </button>
          <button
            onClick={onClose}
            className="flex items-center gap-1 text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full transition"
          >
            <X className="w-3.5 h-3.5" /> Close
          </button>
        </div>

        {/* Realistic Metallic Thermal POS Machine Head */}
        <div
          className={`w-full bg-gradient-to-b from-zinc-800 via-zinc-900 to-black rounded-t-3xl p-4 border-x border-t border-zinc-700 shadow-2xl transition-transform ${
            !isDonePrinting ? 'animate-pulse' : ''
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isDonePrinting ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-400 animate-ping'
                }`}
              />
              <span className="text-[11px] font-mono tracking-widest uppercase text-zinc-300">
                {isDonePrinting ? 'POS READY • RECEIPT PRINTED' : 'THERMAL POS PRINTING...'}
              </span>
            </div>
            <span className="text-[11px] font-mono text-amber-400">{progressPercent}%</span>
          </div>

          {/* Paper Output Slot */}
          <div className="w-full h-3.5 bg-black rounded-full border border-zinc-700 shadow-inner flex items-center justify-center px-3">
            <div className="w-full h-1 bg-zinc-950 rounded-full" />
          </div>
        </div>

        {/* Extruding Thermal Paper Sheet */}
        <div className="w-[92%] overflow-hidden transition-all duration-300 ease-out">
          <div
            style={{
              maxHeight: `${Math.max(90, progressPercent * 7.5)}px`,
              transition: 'max-height 120ms linear',
            }}
            className="bg-[#FAF9F5] text-zinc-900 font-mono text-xs px-5 pt-4 pb-6 shadow-2xl border-x border-zinc-200 overflow-hidden"
          >
            {/* Header */}
            <div className="text-center border-b border-dashed border-zinc-400 pb-3 mb-3">
              <p className="font-bold text-base tracking-wider">MATRIX FOOD COURT</p>
              <p className="text-[10px] text-zinc-500">SMART TABLE-SCAN DIGITAL POS</p>
              <p className="text-[10px] text-zinc-500 mt-0.5">GSTIN: 27AABCM9042F1Z8</p>
            </div>

            {/* Meta Info */}
            <div className="space-y-1 text-[11px] border-b border-dashed border-zinc-400 pb-3 mb-3">
              <div className="flex justify-between">
                <span className="text-zinc-500">ORDER NO:</span>
                <span className="font-bold">{order.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">CUSTOMER:</span>
                <span className="font-bold">{order.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">TABLE NO:</span>
                <span className="font-bold">#{order.tableNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">PAYMENT:</span>
                <span className="font-bold text-emerald-700">{order.paymentMethod} • PAID</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">EST. READY IN:</span>
                <span className="font-bold text-amber-700">~{order.estimatedMinutes} MINS</span>
              </div>
            </div>

            {/* Outlet-Wise Split Items */}
            <div className="space-y-3 border-b border-dashed border-zinc-400 pb-3 mb-3">
              {order.outletGroups.map((group) => (
                <div key={group.outletId} className="bg-zinc-100/80 p-2 rounded border border-zinc-200">
                  <div className="flex justify-between items-center font-bold text-[11px] text-zinc-800 border-b border-zinc-300 pb-1 mb-1">
                    <span>{group.outletName.toUpperCase()}</span>
                    <span className="text-[9px] bg-zinc-800 text-white px-1.5 py-0.5 rounded">
                      DIRECT CREDIT
                    </span>
                  </div>
                  {group.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-[11px] py-0.5">
                      <span className="truncate pr-2">
                        {item.qty} x {item.name}
                      </span>
                      <span className="font-semibold shrink-0">₹{item.price * item.qty}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-[10px] font-bold text-emerald-800 border-t border-dashed border-zinc-300 mt-1 pt-1">
                    <span>Routed to {group.outletName}:</span>
                    <span>₹{group.outletTotal}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="space-y-1 text-[11px] border-b border-dashed border-zinc-400 pb-3 mb-3">
              <div className="flex justify-between">
                <span>Item Subtotal</span>
                <span>₹{order.subtotal}</span>
              </div>
              <div className="flex justify-between">
                <span>CGST + SGST (5%)</span>
                <span>₹{order.gst}</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-1 text-black">
                <span>TOTAL PAID</span>
                <span>₹{order.grandTotal}</span>
              </div>
            </div>

            {/* Barcode & Footer */}
            <div className="text-center space-y-1.5">
              <div className="h-8 w-4/5 mx-auto bg-[repeating-linear-gradient(90deg,#18181b_0px,#18181b_2px,transparent_2px,transparent_4px,#18181b_4px,#18181b_5px,transparent_5px,transparent_8px)] opacity-85" />
              <p className="text-[10px] tracking-widest text-zinc-600">{order.id}-MATRIX-POS</p>
              <p className="text-[10px] text-zinc-500">Thank you for dining at Matrix Food Court!</p>
            </div>
          </div>

          {/* Serrated Paper Tear-Off Edge */}
          <div
            className="h-3 w-full bg-[#FAF9F5]"
            style={{
              clipPath:
                'polygon(0% 0%, 4% 100%, 8% 0%, 12% 100%, 16% 0%, 20% 100%, 24% 0%, 28% 100%, 32% 0%, 36% 100%, 40% 0%, 44% 100%, 48% 0%, 52% 100%, 56% 0%, 60% 100%, 64% 0%, 68% 100%, 72% 0%, 76% 100%, 80% 0%, 84% 100%, 88% 0%, 92% 100%, 96% 0%, 100% 100%, 100% 0%)',
            }}
          />
        </div>

        {/* Action Buttons after Printing Completes */}
        {isDonePrinting && (
          <div className="w-[92%] mt-4 flex flex-col sm:flex-row gap-2.5 animate-fadeIn">
            <button
              onClick={handleDownloadPdf}
              className="flex-1 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download PDF Receipt
            </button>
            <button
              onClick={onClose}
              className="bg-zinc-800 hover:bg-zinc-700 text-white font-semibold py-3 px-4 rounded-2xl flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Scissors className="w-4 h-4 text-amber-400" />
              Track Live Order
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
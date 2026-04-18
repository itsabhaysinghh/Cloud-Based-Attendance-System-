import { useState } from 'react';
import { AlertCircle, CheckCircle, Clock, CreditCard, X, Smartphone, Wallet, ChevronRight, Shield, Lock } from 'lucide-react';

interface FeesProps {
    studentId: string;
}

const TODAY = new Date();
const dueDate = new Date(TODAY.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString();

type FeeStatus = 'Paid' | 'Pending' | 'Overdue';
interface Fee {
    id: string;
    description: string;
    amount: number;
    dueDate: string;
    status: FeeStatus;
    paymentDate: string | null;
}

const INITIAL_FEES: Fee[] = [
    { id: 'f1', description: 'Tuition Fee – Semester 1', amount: 45000, dueDate: '2026-01-15', status: 'Paid', paymentDate: '2026-01-10' },
    { id: 'f2', description: 'Library & Lab Fee', amount: 3500, dueDate: '2026-01-15', status: 'Paid', paymentDate: '2026-01-10' },
    { id: 'f3', description: 'Examination Fee – Semester 1', amount: 1500, dueDate, status: 'Pending', paymentDate: null },
    { id: 'f4', description: 'Hostel & Mess Dues', amount: 32000, dueDate: '2026-01-20', status: 'Overdue', paymentDate: null },
];

type PayMode = 'cc' | 'dc' | 'upi' | 'paylater' | null;

const STATUS_ICON: Record<FeeStatus, JSX.Element> = {
    Paid: <CheckCircle className="w-6 h-6 text-green-600" />,
    Pending: <Clock className="w-6 h-6 text-yellow-600" />,
    Overdue: <AlertCircle className="w-6 h-6 text-red-600" />,
};
const STATUS_BG: Record<FeeStatus, string> = { Paid: 'bg-green-100', Pending: 'bg-yellow-100', Overdue: 'bg-red-100' };
const STATUS_TEXT: Record<FeeStatus, string> = { Paid: 'text-green-600', Pending: 'text-yellow-600', Overdue: 'text-red-600' };

function formatCard(val: string) {
    return val.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
}

export default function Fees({ studentId: _ }: FeesProps) {
    const [fees, setFees] = useState<Fee[]>(INITIAL_FEES);
    const [payingFee, setPayingFee] = useState<Fee | null>(null);
    const [amountType, setAmountType] = useState<'full' | 'custom'>('full');
    const [customAmount, setCustomAmount] = useState('');
    const [amountConfirmed, setAmountConfirmed] = useState(false);
    const [payMode, setPayMode] = useState<PayMode>(null);
    const [cardNum, setCardNum] = useState('');
    const [cardName, setCardName] = useState('');
    const [expiry, setExpiry] = useState('');
    const [cvv, setCvv] = useState('');
    const [processing, setProcessing] = useState(false);
    const [success, setSuccess] = useState(false);

    const totalPaid = fees.filter(f => f.status === 'Paid').reduce((s, f) => s + f.amount, 0);
    const totalPending = fees.filter(f => f.status !== 'Paid').reduce((s, f) => s + f.amount, 0);

    // Effective amount to charge
    const effectiveAmount = amountType === 'full'
        ? (payingFee?.amount ?? 0)
        : Math.min(parseInt(customAmount) || 0, payingFee?.amount ?? 0);

    const openPayment = (fee: Fee) => {
        setPayingFee(fee);
        setAmountType('full');
        setCustomAmount('');
        setAmountConfirmed(false);
        setPayMode(null);
        setCardNum(''); setCardName(''); setExpiry(''); setCvv('');
        setSuccess(false);
    };

    const closeModal = () => {
        setPayingFee(null);
        setAmountType('full');
        setCustomAmount('');
        setAmountConfirmed(false);
        setPayMode(null);
        setSuccess(false);
    };

    const handlePay = async () => {
        setProcessing(true);
        await new Promise(r => setTimeout(r, 1800));
        // Mark as Paid if full amount, or keep as Pending with reduced balance (simplified)
        setFees(prev => prev.map(f =>
            f.id === payingFee!.id
                ? { ...f, status: 'Paid', paymentDate: new Date().toISOString() }
                : f
        ));
        setProcessing(false);
        setSuccess(true);
    };

    const canPay =
        payMode === 'upi' || payMode === 'paylater' ||
        ((payMode === 'cc' || payMode === 'dc') &&
            cardNum.replace(/\s/g, '').length === 16 &&
            cardName.length > 2 &&
            expiry.length === 5 &&
            cvv.length === 3);

    // PhonePe QR image (served from /public)
    const qrSrc = '/phonepay_qr.jpg';

    return (
        <div className="space-y-6">
            {/* Summary cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-green-100 p-5 text-center">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Total Paid</p>
                    <p className="text-2xl font-bold text-green-600">₹{totalPaid.toLocaleString()}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-red-100 p-5 text-center">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Pending</p>
                    <p className="text-2xl font-bold text-red-500">₹{totalPending.toLocaleString()}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-indigo-100 p-5 text-center">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Due In</p>
                    <p className="text-2xl font-bold text-indigo-600">{totalPending > 0 ? '5 days' : 'All clear'}</p>
                </div>
            </div>

            {/* Fee list */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6 border-b border-gray-200 flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-indigo-600" />
                    <h2 className="text-xl font-bold text-gray-900">Fee Payment Status</h2>
                </div>
                <div className="divide-y divide-gray-200">
                    {fees.map((fee) => (
                        <div key={fee.id} className="p-6 flex items-center justify-between hover:bg-gray-50 transition-colors">
                            <div className="flex items-center space-x-4">
                                <div className={`p-3 rounded-full ${STATUS_BG[fee.status]}`}>
                                    {STATUS_ICON[fee.status]}
                                </div>
                                <div>
                                    <h3 className="text-base font-medium text-gray-900">{fee.description}</h3>
                                    <p className="text-sm text-gray-500">Due: {new Date(fee.dueDate).toLocaleDateString()}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="text-right">
                                    <p className="text-xl font-bold text-gray-900">₹{fee.amount.toLocaleString()}</p>
                                    <p className={`text-sm font-medium mt-0.5 ${STATUS_TEXT[fee.status]}`}>{fee.status}</p>
                                    {fee.paymentDate && (
                                        <p className="text-xs text-gray-400 mt-0.5">Paid: {new Date(fee.paymentDate).toLocaleDateString()}</p>
                                    )}
                                </div>
                                {fee.status !== 'Paid' && (
                                    <button
                                        onClick={() => openPayment(fee)}
                                        className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-sm font-semibold px-4 py-2.5 rounded-lg shadow transition-all"
                                    >
                                        Pay Now <ChevronRight className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* ── Payment Modal ─────────────────────────────────────────── */}
            {payingFee && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
                        {/* Header */}
                        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-5 text-white flex justify-between items-start">
                            <div>
                                <p className="text-sm font-medium opacity-80">Paying for</p>
                                <h3 className="text-lg font-bold mt-0.5">{payingFee.description}</h3>
                                <div className="flex items-baseline gap-2 mt-1">
                                    <p className="text-3xl font-extrabold">₹{effectiveAmount > 0 ? effectiveAmount.toLocaleString() : payingFee.amount.toLocaleString()}</p>
                                    {amountType === 'custom' && effectiveAmount > 0 && (
                                        <span className="text-sm opacity-70 line-through">₹{payingFee.amount.toLocaleString()}</span>
                                    )}
                                </div>
                            </div>
                            <button onClick={closeModal} className="p-1 hover:bg-white/20 rounded-full transition">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6">
                            {success ? (
                                /* ── Success ── */
                                <div className="text-center py-4">
                                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <CheckCircle className="w-10 h-10 text-green-600" />
                                    </div>
                                    <h4 className="text-xl font-bold text-gray-900">Payment Successful!</h4>
                                    <p className="text-gray-500 mt-2">₹{effectiveAmount.toLocaleString()} paid successfully.</p>
                                    <p className="text-xs text-gray-400 mt-1">Ref: TXN{Date.now()}</p>
                                    <button
                                        onClick={closeModal}
                                        className="mt-6 w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-xl transition"
                                    >
                                        Done
                                    </button>
                                </div>
                            ) : (
                                <>
                                    {/* ── Step 1: Amount selection ── */}
                                    {!amountConfirmed && (
                                        <div className="space-y-4">
                                            <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Choose Amount</p>

                                            {/* Full amount option */}
                                            <button
                                                onClick={() => setAmountType('full')}
                                                className={`w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all ${amountType === 'full'
                                                    ? 'border-indigo-500 bg-indigo-50'
                                                    : 'border-gray-200 hover:border-gray-300'
                                                    }`}
                                            >
                                                <div className="text-left">
                                                    <p className="font-semibold text-gray-900">Pay Full Amount</p>
                                                    <p className="text-sm text-gray-500">Clear the entire outstanding balance</p>
                                                </div>
                                                <span className="text-lg font-bold text-indigo-600">₹{payingFee.amount.toLocaleString()}</span>
                                            </button>

                                            {/* Custom amount option */}
                                            <button
                                                onClick={() => setAmountType('custom')}
                                                className={`w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all ${amountType === 'custom'
                                                    ? 'border-purple-500 bg-purple-50'
                                                    : 'border-gray-200 hover:border-gray-300'
                                                    }`}
                                            >
                                                <div className="text-left">
                                                    <p className="font-semibold text-gray-900">Custom Amount</p>
                                                    <p className="text-sm text-gray-500">Pay a partial amount of your choice</p>
                                                </div>
                                                <Wallet className="w-5 h-5 text-purple-500" />
                                            </button>

                                            {/* Custom input */}
                                            {amountType === 'custom' && (
                                                <div>
                                                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Enter Amount (₹)</label>
                                                    <div className="relative mt-1">
                                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-semibold">₹</span>
                                                        <input
                                                            type="number"
                                                            min={1}
                                                            max={payingFee.amount}
                                                            placeholder={`1 – ${payingFee.amount.toLocaleString()}`}
                                                            value={customAmount}
                                                            onChange={e => setCustomAmount(e.target.value)}
                                                            className="w-full border-2 border-purple-200 focus:border-purple-500 rounded-xl pl-8 pr-4 py-3 text-lg font-semibold focus:outline-none transition"
                                                            autoFocus
                                                        />
                                                    </div>
                                                    {customAmount && parseInt(customAmount) > payingFee.amount && (
                                                        <p className="text-xs text-red-500 mt-1">Cannot exceed ₹{payingFee.amount.toLocaleString()}</p>
                                                    )}
                                                </div>
                                            )}

                                            <button
                                                onClick={() => setAmountConfirmed(true)}
                                                disabled={
                                                    amountType === 'custom' &&
                                                    (parseInt(customAmount) <= 0 || !customAmount || parseInt(customAmount) > payingFee.amount)
                                                }
                                                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2"
                                            >
                                                Continue → Choose Payment Method
                                            </button>
                                        </div>
                                    )}

                                    {/* ── Step 2: Mode selection (after amount confirmed) ── */}
                                    {amountConfirmed && !payMode && (
                                        <div className="space-y-3">
                                            <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-4">Select Payment Method</p>
                                            {[
                                                { id: 'upi', label: 'UPI', sub: 'PhonePe, GPay, Paytm…', icon: <Smartphone className="w-6 h-6 text-purple-600" />, bg: 'bg-purple-50 border-purple-200' },
                                                { id: 'cc', label: 'Credit Card', sub: 'Visa, Mastercard, Rupay', icon: <CreditCard className="w-6 h-6 text-blue-600" />, bg: 'bg-blue-50 border-blue-200' },
                                                { id: 'dc', label: 'Debit Card', sub: 'Visa, Mastercard, Rupay', icon: <CreditCard className="w-6 h-6 text-teal-600" />, bg: 'bg-teal-50 border-teal-200' },
                                                { id: 'paylater', label: 'Pay Later', sub: 'Pay within 30 days', icon: <Wallet className="w-6 h-6 text-orange-600" />, bg: 'bg-orange-50 border-orange-200' },
                                            ].map(m => (
                                                <button
                                                    key={m.id}
                                                    onClick={() => setPayMode(m.id as PayMode)}
                                                    className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 hover:shadow-md active:scale-[0.98] transition-all text-left ${m.bg}`}
                                                >
                                                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm">
                                                        {m.icon}
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className="font-semibold text-gray-900">{m.label}</p>
                                                        <p className="text-xs text-gray-500">{m.sub}</p>
                                                    </div>
                                                    <ChevronRight className="w-4 h-4 text-gray-400" />
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {/* ── UPI QR ── */}
                                    {payMode === 'upi' && (
                                        <div className="text-center space-y-4">
                                            <button onClick={() => setPayMode(null)} className="text-xs text-indigo-600 hover:underline mb-1">← Change method</button>
                                            <p className="font-semibold text-gray-700">Scan with any UPI app</p>
                                            <div className="flex justify-center">
                                                <div className="p-3 bg-black rounded-2xl shadow-lg">
                                                    <img
                                                        src={qrSrc}
                                                        alt="PhonePe UPI QR Code"
                                                        className="w-52 h-52 rounded-lg object-cover"
                                                    />
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
                                                <span className="font-mono text-indigo-600 font-semibold">college@upi</span>
                                            </div>
                                            <p className="text-xs text-gray-400">Amount ₹{effectiveAmount.toLocaleString()} will be auto-filled</p>
                                            <div className="flex gap-2 pt-2">
                                                {['PhonePe', 'GPay', 'Paytm', 'BHIM'].map(app => (
                                                    <span key={app} className="flex-1 text-center text-xs py-1.5 bg-gray-100 rounded-lg text-gray-600 font-medium">{app}</span>
                                                ))}
                                            </div>
                                            <button
                                                onClick={handlePay}
                                                disabled={processing}
                                                className="w-full mt-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2"
                                            >
                                                {processing ? <><span className="animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4" /> Confirming…</> : 'I have paid'}
                                            </button>
                                        </div>
                                    )}

                                    {/* ── Card (CC / DC) ── */}
                                    {(payMode === 'cc' || payMode === 'dc') && (
                                        <div className="space-y-4">
                                            <button onClick={() => setPayMode(null)} className="text-xs text-indigo-600 hover:underline">← Change method</button>

                                            {/* Card preview */}
                                            <div className={`rounded-2xl p-5 text-white relative overflow-hidden shadow-lg ${payMode === 'cc' ? 'bg-gradient-to-br from-blue-600 to-indigo-700' : 'bg-gradient-to-br from-teal-500 to-emerald-600'}`}>
                                                <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -translate-y-10 translate-x-10" />
                                                <p className="text-xs font-medium opacity-70 uppercase tracking-wider">{payMode === 'cc' ? 'Credit Card' : 'Debit Card'}</p>
                                                <p className="text-xl font-mono font-bold mt-3 tracking-widest">
                                                    {cardNum || '•••• •••• •••• ••••'}
                                                </p>
                                                <div className="flex justify-between mt-3 text-sm">
                                                    <span className="opacity-80">{cardName || 'CARDHOLDER NAME'}</span>
                                                    <span className="opacity-80">{expiry || 'MM/YY'}</span>
                                                </div>
                                            </div>

                                            <div className="space-y-3">
                                                <div>
                                                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Card Number</label>
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        placeholder="1234 5678 9012 3456"
                                                        value={cardNum}
                                                        onChange={e => setCardNum(formatCard(e.target.value))}
                                                        className="mt-1 w-full border border-gray-200 rounded-xl px-4 py-3 text-base font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Cardholder Name</label>
                                                    <input
                                                        type="text"
                                                        placeholder="As printed on card"
                                                        value={cardName}
                                                        onChange={e => setCardName(e.target.value.toUpperCase())}
                                                        className="mt-1 w-full border border-gray-200 rounded-xl px-4 py-3 uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                    />
                                                </div>
                                                <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Expiry</label>
                                                        <input
                                                            type="text"
                                                            placeholder="MM/YY"
                                                            value={expiry}
                                                            maxLength={5}
                                                            onChange={e => {
                                                                let v = e.target.value.replace(/\D/g, '');
                                                                if (v.length >= 3) v = v.slice(0, 2) + '/' + v.slice(2, 4);
                                                                setExpiry(v);
                                                            }}
                                                            className="mt-1 w-full border border-gray-200 rounded-xl px-4 py-3 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">CVV</label>
                                                        <input
                                                            type="password"
                                                            placeholder="•••"
                                                            maxLength={3}
                                                            value={cvv}
                                                            onChange={e => setCvv(e.target.value.replace(/\D/g, '').slice(0, 3))}
                                                            className="mt-1 w-full border border-gray-200 rounded-xl px-4 py-3 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            <button
                                                onClick={handlePay}
                                                disabled={!canPay || processing}
                                                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2"
                                            >
                                                {processing
                                                    ? <><span className="animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4" /> Processing…</>
                                                    : <><Lock className="w-4 h-4" /> Pay ₹{effectiveAmount.toLocaleString()}</>}
                                            </button>
                                            <p className="text-center text-xs text-gray-400 flex items-center justify-center gap-1">
                                                <Shield className="w-3 h-3" /> 256-bit SSL encrypted
                                            </p>
                                        </div>
                                    )}

                                    {/* ── Pay Later ── */}
                                    {payMode === 'paylater' && (
                                        <div className="space-y-5">
                                            <button onClick={() => setPayMode(null)} className="text-xs text-indigo-600 hover:underline">← Change method</button>
                                            <div className="bg-orange-50 border border-orange-200 rounded-xl p-5 text-center">
                                                <Wallet className="w-10 h-10 text-orange-500 mx-auto mb-3" />
                                                <h4 className="font-bold text-gray-900">Pay Later</h4>
                                                <p className="text-sm text-gray-600 mt-1">₹{effectiveAmount.toLocaleString()} will be added to your outstanding balance. You have <span className="font-semibold text-orange-600">30 days</span> to clear it.</p>
                                            </div>
                                            <div className="bg-yellow-50 rounded-xl p-4 text-xs text-yellow-800 flex gap-2">
                                                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                                                <span>A late payment fee of ₹100 may be added after the grace period.</span>
                                            </div>
                                            <button
                                                onClick={handlePay}
                                                disabled={processing}
                                                className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2"
                                            >
                                                {processing
                                                    ? <><span className="animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4" /> Confirming…</>
                                                    : 'Confirm Pay Later'}
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// 'use client';

// import { useSession } from 'next-auth/react';
// import { useEffect, useState } from 'react';

// export default function VerifyPayments() {
//   const { data: session } = useSession();
//   const [receipts, setReceipts] = useState([]);
//   const [error, setError] = useState<string | null>(null);

//   async function fetchPendingReceipts() {
//     try {
//       const response = await fetch('/api/receipts/pending');
//       if (!response.ok) throw new Error('Failed to fetch pending receipts');
//       const data = await response.json();
//       setReceipts(data.receipts || []);
//       setError(null);
//     } catch (error) {
//       console.error('Error fetching pending receipts:', error);
//       setError('Failed to load receipts');
//     }
//   }

//   async function verifyReceipt(receiptId: number, isVerified: boolean, rejectionReason?: string) {
//     try {
//       const response = await fetch('/api/receipts/verify', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ receiptId, isVerified, rejectionReason }),
//       });
//       if (!response.ok) {
//         const errorData = await response.json();
//         throw new Error(errorData.error || 'Failed to verify receipt');
//       }
//       await fetchPendingReceipts();
//       setError(null);
//     } catch (error: any) {
//       console.error('Error verifying receipt:', error);
//       setError(error.message || 'Failed to verify receipt');
//     }
//   }

//   useEffect(() => {
//     if (!session?.user || session.user.role !== 'ADMIN') return;

//     fetchPendingReceipts();

//     const es = new EventSource('/api/sse');
//     es.onmessage = (event) => {
//       const data = JSON.parse(event.data);
//       if (data.event === 'new_receipt') {
//         fetchPendingReceipts();
//       }
//     };
//     es.onerror = () => {
//       console.error('SSE connection error');
//       es.close();
//     };
//     return () => es.close();
//   }, [session]);

//   if (!session?.user || session.user.role !== 'ADMIN') return <div>Unauthorized</div>;

//   return (
//     <div className="p-4">
//       <h1 className="text-2xl mb-4">Verify Payments</h1>
//       {error && <div className="text-red-500 mb-4">{error}</div>}
//       <ul>
//         {receipts.map((receipt: any) => (
//           <li key={receipt.id} className="mb-2">
//             <div>Receipt ID: {receipt.id}</div>
//             <div>
//               <a href={receipt.url} target="_blank" rel="noopener noreferrer">
//                 View Receipt
//               </a>
//             </div>
//             <button
//               onClick={() => verifyReceipt(receipt.id, true)}
//               className="bg-green-500 text-white px-2 py-1 mr-2"
//             >
//               Approve
//             </button>
//             <button
//               onClick={() => verifyReceipt(receipt.id, false, 'Invalid receipt')}
//               className="bg-red-500 text-white px-2 py-1"
//             >
//               Reject
//             </button>
//           </li>
//         ))}
//       </ul>
//     </div>
//   );
// }


'use client'

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { format } from 'date-fns';
import 'bootstrap/dist/css/bootstrap.min.css';

interface Receipt {
  id: number;
  subscriptionId: number;
  subscription: {
    user: { id: number; name: string | null; email: string | null };
    plan: { name: string; price: number };
    startDate: string;
    endDate: string;
  };
  url: string;
  originalName: string;
  fileSize: number;
  mimeType: string;
  createdAt: string;
}

const VerifyPaymentsPage: React.FC = () => {
  const { data: session } = useSession();
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState<{ [key: number]: string }>({});

  useEffect(() => {
    if (session?.user?.role !== 'ADMIN') return;

    const fetchPendingReceipts = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/receipts/pending');
        const data = await response.json();
        setReceipts(data.receipts || []);
      } catch (err) {
        setError('Failed to load pending receipts');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchPendingReceipts();
    const interval = setInterval(fetchPendingReceipts, 30000); // Poll every 30 seconds
    return () => clearInterval(interval);
  }, [session]);

  const handleVerify = async (receiptId: number, isVerified: boolean, userId: number) => {
    try {
      const response = await fetch('/api/receipts/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiptId,
          isVerified,
          rejectionReason: isVerified ? null : rejectionReason[receiptId] || 'No reason provided',
          
        }),
      });

      if (response.ok) {
        alert(isVerified ? 'Receipt approved, subscription and account activated' : 'Receipt rejected, subscription expired');
        setReceipts((prev) => prev.filter((receipt) => receipt.id !== receiptId));
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to process verification');
      }
    } catch (err) {
      setError('An error occurred during verification');
      console.error(err);
    }
  };

  const handleRejectionReasonChange = (receiptId: number, value: string) => {
    setRejectionReason((prev) => ({ ...prev, [receiptId]: value }));
  };

  if (!session || session.user?.role !== 'ADMIN') {
    return <div className="container py-4">Unauthorized access</div>;
  }

  return (
    <>
      <link
        href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css"
        rel="stylesheet"
        integrity="sha384-9ndCyUaIbzAi2FUVXJi0CjmCapSmO7SnpJef0486qhLnuZ2cdeRhO02iuK6FUUVM"
        crossOrigin="anonymous"
      />
      <div className="container py-4">
        <h1 className="display-6 fw-bold mb-4">Verify Payments</h1>

        {loading && <p className="text-muted">Loading...</p>}
        {error && <p className="text-danger">{error}</p>}

        {receipts.length === 0 && !loading && (
          <p className="text-muted">No pending receipts to verify.</p>
        )}

        <div className="row">
          {receipts.map((receipt) => (
            <div key={receipt.id} className="col-md-6 mb-4">
              <div className="card shadow-sm">
                <div className="card-body">
                  <h3 className="card-title h5 fw-semibold">Receipt #{receipt.id}</h3>
                  <p>User: {receipt.subscription.user.name || receipt.subscription.user.email}</p>
                  <p>Plan: {receipt.subscription.plan.name} (LKR {receipt.subscription.plan.price})</p>
                  <p>Subscription Period: {format(new Date(receipt.subscription.startDate), 'PPP')} - {format(new Date(receipt.subscription.endDate), 'PPP')}</p>
                  <p>Uploaded: {format(new Date(receipt.createdAt), 'PPP HH:mm:ss')}</p>
                  <p>File: {receipt.originalName} ({(receipt.fileSize / 1024).toFixed(2)} KB)</p>
                  <img src={receipt.url} alt="Receipt" className="img-fluid mb-3" style={{ maxHeight: '200px', objectFit: 'contain' }} />
                  <div className="mb-3">
                    <label htmlFor={`rejection-reason-${receipt.id}`} className="form-label">Rejection Reason (optional)</label>
                    <textarea
                      className="form-control"
                      id={`rejection-reason-${receipt.id}`}
                      value={rejectionReason[receipt.id] || ''}
                      onChange={(e) => handleRejectionReasonChange(receipt.id, e.target.value)}
                      placeholder="Enter reason if rejecting"
                    />
                  </div>
                  <div className="d-flex gap-2">
                    <button
                      className="btn btn-success"
                      onClick={() => handleVerify(receipt.id, true, receipt.subscription.user.id)}
                    >
                      Approve
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => handleVerify(receipt.id, false, receipt.subscription.user.id)}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <Link href="/admin" className="btn btn-outline-secondary mt-4">
          Back to Dashboard
        </Link>
      </div>
    </>
  );
};

export default VerifyPaymentsPage;

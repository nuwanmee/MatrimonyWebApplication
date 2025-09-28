
'use client'

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { format } from 'date-fns';

const primary = '#6a6da7';
const secondary = '#dd90a6';

interface Plan {
  id: number;
  name: string;
  description: string | null;
  price: number;
  duration: number;
  features: string | null;
  isPopular: boolean;
}

const SubscribePage: React.FC = () => {
  const { data: session } = useSession();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [currentSubscription, setCurrentSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<number | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);

  useEffect(() => {
    const fetchPlansAndSubscription = async () => {
      try {
        setLoading(true);
        const plansResponse = await fetch('/api/plans');
        const plansData = await plansResponse.json();
        setPlans(plansData);

        if (session?.user?.id) {
          const subscriptionResponse = await fetch(`/api/subscriptions?userId=${session.user.id}`);
          const subscriptionData = await subscriptionResponse.json();
          setCurrentSubscription(subscriptionData);
        }
      } catch (err) {
        setError('Failed to load plans or subscription');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchPlansAndSubscription();
  }, [session]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type.startsWith('image/') && file.size <= 5 * 1024 * 1024) {
        setReceiptFile(file);
      } else {
        setError('Please upload a valid image file (max 5MB)');
      }
    }
  };

  const handleSubscribe = async (planId: number) => {
    if (!session?.user?.id) {
      alert('Please log in to subscribe');
      return;
    }

    if (planId !== 1 && !receiptFile) {
      setError('Please upload a payment receipt');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('userId', session.user.id);
      formData.append('planId', planId.toString());
      if (receiptFile) {
        formData.append('receipt', receiptFile);
      }

      const response = await fetch('/api/subscriptions', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        alert(data.message || 'Subscription request submitted! Awaiting receipt verification.');
        window.location.reload();
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to subscribe');
      }
    } catch (err) {
      setError('An error occurred while subscribing');
      console.error(err);
    }
  };

  return (
    <>
      <link
        href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css"
        rel="stylesheet"
        integrity="sha384-9ndCyUaIbzAi2FUVXJi0CjmCapSmO7SnpJef0486qhLnuZ2cdeRhO02iuK6FUUVM"
        crossOrigin="anonymous"
      />
      <div className="container py-4">
        <h1 className="display-6 fw-bold mb-4" style={{ color: primary }}>
          Choose Your Subscription Plan
        </h1>

        {loading && <p className="text-muted">Loading...</p>}
        {error && <p className="text-danger">{error}</p>}

        {currentSubscription && (
          <div className="mb-4 p-4 bg-light border rounded">
            <h2 className="h5 fw-semibold">Current Subscription</h2>
            <p>Plan: {currentSubscription.plan.name}</p>
            <p>
              Status: {currentSubscription.status}
              {currentSubscription.status === 'ACTIVE' && (
                <>
                  {' (Ends: '}
                  {format(new Date(currentSubscription.endDate), 'PPP')}
                  {')'}
                </>
              )}
              {currentSubscription.status === 'PENDING' && (
                <span className="text-warning"> (Awaiting receipt verification)</span>
              )}
            </p>
            {currentSubscription.status === 'EXPIRED' && (
              <p className="text-danger">Please subscribe to activate your profile</p>
            )}
          </div>
        )}

        <div className="row">
          {plans.map((plan) => (
            <div key={plan.id} className="col-md-4 mb-4">
              <div className={`card h-100 shadow-sm ${plan.isPopular ? 'border-primary' : 'border-secondary'}`} style={{ borderWidth: '2px' }}>
                <div className="card-body text-center">
                  <h3 className="card-title h4 fw-bold" style={{ color: plan.isPopular ? primary : secondary }}>{plan.name}</h3>
                  <p className="card-text text-muted">{plan.description}</p>
                  <p className="card-text fs-5">
                    <strong>{plan.price === 0 ? 'Free' : `LKR ${plan.price}`}</strong>
                    {plan.price === 0 ? ' for 7 days' : ` for ${plan.duration} days`}
                  </p>
                  {plan.features && (
                    <ul className="list-unstyled mb-3">
                      {plan.features.split(',').map((feature, index) => (
                        <li key={index} className="mb-1">✓ {feature.trim()}</li>
                      ))}
                    </ul>
                  )}
                  {plan.id !== 1 && (
                    <div className="mb-3">
                      <label htmlFor={`receipt-${plan.id}`} className="form-label">Upload Payment Receipt</label>
                      <input
                        type="file"
                        className="form-control"
                        id={`receipt-${plan.id}`}
                        accept="image/*"
                        onChange={handleFileChange}
                        disabled={currentSubscription?.status === 'ACTIVE' || currentSubscription?.status === 'PENDING'}
                      />
                    </div>
                  )}
                  <button
                    className={`btn w-100 ${plan.isPopular ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ backgroundColor: plan.isPopular ? primary : secondary, borderColor: plan.isPopular ? primary : secondary }}
                    onClick={() => {
                      setSelectedPlan(plan.id);
                      handleSubscribe(plan.id);
                    }}
                    disabled={currentSubscription?.status === 'ACTIVE' || currentSubscription?.status === 'PENDING'}
                  >
                    {currentSubscription?.status === 'ACTIVE' ? 'Active' : currentSubscription?.status === 'PENDING' ? 'Pending Verification' : plan.id === 1 ? 'Activate Free Plan' : 'Subscribe'}
                  </button>
                </div>
                {plan.isPopular && (
                  <span
                    className="position-absolute top-0 end-0 badge bg-primary"
                    style={{ transform: 'translate(50%, -50%)', fontSize: '0.9rem' }}
                  >
                    Popular
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 p-4 bg-light border rounded">
          <h3 className="h5 fw-semibold">Payment Instructions</h3>
          <p>Please deposit the subscription amount to:</p>
          <ul className="list-unstyled">
            <li><strong>Bank:</strong> Bank of Ceylon (BOC)</li>
            <li><strong>Branch:</strong> Kurunegala</li>
            <li><strong>Account Number:</strong> 12345678</li>
          </ul>
          <p>Upload a clear photo of the payment receipt (physical or electronic) using the input above. Your subscription will be activated after admin verification.</p>
        </div>

        <Link href="/profile" className="btn btn-outline-secondary mt-4">
          Back to Profile
        </Link>
      </div>
    </>
  );
};

export default SubscribePage;

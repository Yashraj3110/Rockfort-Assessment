export default function PaymentSuccess() {
  return (
    <div className="container py-5 text-center">
      <h2>Payment submitted</h2>
      <p>
        We're confirming your payment. Your wallet will update after Stripe
        verifies it.
      </p>
    </div>
  );
}

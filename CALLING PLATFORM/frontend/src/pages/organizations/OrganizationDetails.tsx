import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../../services/api";

interface Organization {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  company_name: string | null;
  status: string;
  sms_enabled: boolean;
  call_transfer_enabled: boolean;
  caller_memory_enabled: boolean;
  ai_agents: any[];
  wallet: Wallet | null;
}
interface Payment {
  id: number;
  package_id: number | null;
  amount: string | number;
  credits: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "cancelled";
  paid_at: string | null;
  created_at: string;
  package?: {
    id: number;
    name: string;
    credits: number;
  } | null;
}
interface WalletTransaction {
  id: number;
  type: "credit" | "debit";
  credits: string | number;
  balance_after: string | number;
  description: string | null;
  created_at: string;
}

interface Wallet {
  id: number;
  balance: string | number;
  transactions: WalletTransaction[];
}
export default function OrganizationDetails() {
  const { id } = useParams();
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentLoading, setPaymentLoading] = useState(false);

  const fetchPayments = async () => {
    setPaymentLoading(true);

    try {
      const response = await api.get(`/organizations/${id}/payments`);

      setPayments(response.data.data);
    } catch (error) {
      console.error("Failed to load payment history:", error);
    } finally {
      setPaymentLoading(false);
    }
  };
  const fetchOrganization = async () => {
    if (!id) {
      console.error("Organization ID is missing");
      setLoading(false);
      return;
    }

    try {
      console.log("Fetching organization:", id);

      const response = await api.get(`/organizations/${id}`);

      console.log("Organization API response:", response.data);

      setOrganization(response.data.organization);
    } catch (error: any) {
      console.error(
        "Failed to load organization:",
        error.response?.data || error.message,
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrganization();
    fetchPayments();
  }, [id]);

  if (loading) return <div className="p-4">Loading organization...</div>;

  if (!organization) {
    return <div className="p-4">Organization not found.</div>;
  }

  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3>{organization.name}</h3>
          <p className="text-muted mb-0">{organization.email}</p>
        </div>

        <Link to="/organizations" className="btn btn-outline-secondary">
          Back to Organizations
        </Link>
      </div>

      <div className="card mb-4">
        <div className="card-body">
          <h5>Organization Information</h5>
          <p>
            <strong>Company:</strong> {organization.company_name || "-"}
          </p>
          <p>
            <strong>Phone:</strong> {organization.phone || "-"}
          </p>
          <p>
            <strong>Status:</strong> {organization.status}
          </p>

          <h6 className="mt-3">Enabled Features</h6>
          <p>SMS: {organization.sms_enabled ? "Enabled" : "Disabled"}</p>
          <p>
            Call Transfer:{" "}
            {organization.call_transfer_enabled ? "Enabled" : "Disabled"}
          </p>
          <p>
            Caller Memory:{" "}
            {organization.caller_memory_enabled ? "Enabled" : "Disabled"}
          </p>
        </div>
      </div>

      <div className="card mb-4">
        <div className="card-body">
          <h5>AI Agents ({organization.ai_agents?.length || 0})</h5>

          {organization.ai_agents?.length ? (
            <ul>
              {organization.ai_agents.map((agent) => (
                <li key={agent.id}>
                  {agent.name} — {agent.direction} — {agent.status}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted mb-0">No AI agents found.</p>
          )}
        </div>
      </div>

      <div className="row">
        <div className="col-md-6 mb-4">
          <div className="card h-100">
            <div className="card-body">
              <h5>Wallet Balance</h5>

              <h3 className="text-primary">
                ₹
                {Number(organization.wallet?.balance ?? 0).toLocaleString(
                  "en-IN",
                  {
                    minimumFractionDigits: 2,
                  },
                )}
              </h3>

              <p className="text-muted mb-0">Available credits</p>
            </div>
          </div>
        </div>

        <div className="col-md-6 mb-4">
          <div className="card h-100">
            <div className="card-body">
              <h5>Recent Wallet Transactions</h5>

              {organization.wallet?.transactions?.length ? (
                <div className="table-responsive">
                  <table className="table table-sm">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Credits</th>
                        <th>Balance</th>
                      </tr>
                    </thead>

                    <tbody>
                      {organization.wallet.transactions.map((transaction) => (
                        <tr key={transaction.id}>
                          <td>
                            <span
                              className={`badge ${
                                transaction.type === "credit"
                                  ? "bg-success"
                                  : "bg-danger"
                              }`}
                            >
                              {transaction.type}
                            </span>
                          </td>

                          <td>
                            {Number(transaction.credits).toLocaleString(
                              "en-IN",
                            )}
                          </td>

                          <td>
                            ₹
                            {Number(transaction.balance_after).toLocaleString(
                              "en-IN",
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted mb-0">No wallet transactions found.</p>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="card mt-4">
        <div className="card-header">
          <h5 className="mb-0">Package Purchase History</h5>
        </div>

        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead>
              <tr>
                <th>Package</th>
                <th>Credits</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Payment Date</th>
              </tr>
            </thead>

            <tbody>
              {paymentLoading ? (
                <tr>
                  <td colSpan={5} className="text-center py-3">
                    Loading payments...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-3">
                    No payment history found.
                  </td>
                </tr>
              ) : (
                payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{payment.package?.name || "Deleted package"}</td>
                    <td>{payment.credits.toLocaleString()}</td>
                    <td>
                      {payment.currency.toUpperCase()}{" "}
                      {Number(payment.amount).toFixed(2)}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          payment.status === "paid"
                            ? "bg-success"
                            : payment.status === "pending"
                              ? "bg-warning text-dark"
                              : "bg-danger"
                        }`}
                      >
                        {payment.status}
                      </span>
                    </td>
                    <td>
                      {payment.paid_at
                        ? new Date(payment.paid_at).toLocaleString()
                        : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

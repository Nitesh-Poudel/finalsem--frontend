import { useState, useEffect } from "react";
import axios from "axios";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";
import { CiShoppingCart } from "react-icons/ci";
import { BsFillCreditCardFill, BsCheckCircleFill } from "react-icons/bs";
import Navbar from "./Navbar";
import { useNavigate } from "react-router-dom";

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchOrders() {
      const storedUser = localStorage.getItem("user");
      if (!storedUser) {
        navigate("/login");
        return;
      }

      const user = JSON.parse(storedUser);

      try {
        const res = await axios.get(
          "http://127.0.0.1:8000/api/user/orders/history",
          {
            headers: {
              Authorization: `Bearer ${user.token}`,
            },
          }
        );

        // Sort latest first
        const sortedOrders = res.data.orders.sort(
          (a, b) => new Date(b.created_at) - new Date(a.created_at)
        );
        setOrders(sortedOrders);

        // Expand the latest order by default
        if (sortedOrders.length > 0) {
          setExpandedOrderId(sortedOrders[0].id);
        }
      } catch (error) {
        console.error("Failed to fetch orders:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchOrders();
  }, [navigate]);

  function toggleExpand(orderId) {
    setExpandedOrderId(expandedOrderId === orderId ? null : orderId);
  }

  if (loading)
    return <p className="text-center mt-10 text-gray-500">Loading orders...</p>;

  // Static totals for now
  const totalOrders = orders.length;
  const totalSpends = 1500;
  const totalSaves = 250;

  // Format date nicely
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <Navbar backStatus={true} cartStatus={false} />

      <div className="max-w-6xl mx-auto p-6">
        {/* Summary cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white shadow-md rounded-xl p-6 flex flex-col items-center text-center hover:scale-105 transition-all">
            <CiShoppingCart className="text-4xl text-amber-500 mb-2" />
            <p className="font-semibold text-gray-500">Total Orders</p>
            <p className="text-2xl font-bold">{totalOrders}</p>
          </div>
          <div className="bg-white shadow-md rounded-xl p-6 flex flex-col items-center text-center hover:scale-105 transition-all">
            <BsFillCreditCardFill className="text-4xl text-green-500 mb-2" />
            <p className="font-semibold text-gray-500">Total Spent</p>
            <p className="text-2xl font-bold">Rs {totalSpends.toFixed(2)}</p>
          </div>
          <div className="bg-white shadow-md rounded-xl p-6 flex flex-col items-center text-center hover:scale-105 transition-all">
            <BsCheckCircleFill className="text-4xl text-red-500 mb-2" />
            <p className="font-semibold text-gray-500">Total Saved</p>
            <p className="text-2xl font-bold">Rs {totalSaves.toFixed(2)}</p>
          </div>
        </div>

        <h1 className="text-3xl font-bold mb-6">Order History</h1>

        {orders.length === 0 ? (
          <p className="text-gray-500 text-center">You have no orders yet.</p>
        ) : (
          <div className="flex flex-col gap-6">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-xl shadow-md p-4 hover:shadow-lg transition-all"
              >
                {/* Order Header */}
                <div
                  className="flex justify-between items-center cursor-pointer"
                  onClick={() => toggleExpand(order.id)}
                >
                  <div>
                    <p className="font-semibold text-lg">
                      Table {order.table_number} — {formatDate(order.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <p
                      className={`font-semibold ${
                        order.status === "completed"
                          ? "text-green-500"
                          : order.status === "queued"
                          ? "text-yellow-500"
                          : "text-red-500"
                      }`}
                    >
                      {/* {order.status.toUpperCase()} */}
                    </p>
                    {expandedOrderId === order.id ? <FiChevronUp /> : <FiChevronDown />}
                  </div>
                </div>

                {/* Expanded Order Items */}
                {expandedOrderId === order.id && (
                  <div className="mt-4 border-t pt-4 flex flex-col gap-4">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between items-center gap-3 bg-gray-50 rounded-lg p-3 hover:bg-gray-100 transition-all"
                      >
                        <div className="flex items-center gap-3 ">
                          <img
                            src={item.product.media || "/burger.jpg"} 
                            alt={item.product.name}
                            className="w-14 h-14 rounded-lg object-cover"
                          />
                          <div className="flex flex-col">
                            <p className="font-semibold">{item.product.name}</p>
                            <p className="text-sm text-gray-500">{item.product.description}</p>
                            <p className="text-xs text-gray-600 mt-1">
                              Food: {item.product.food_type} | Course: {item.product.course_type}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end">
                          <p className="text-sm">Qty: {item.quantity}</p>
                          <p className="font-semibold text-lg">
                            Rs {(Number(item.product.price) * Number(item.quantity)).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    ))}
                    <div className="mt-3 flex justify-between font-semibold text-lg border-t pt-3">
                      <p>Total Amount:</p>
                      <p>Rs {Number(order.total_amount).toFixed(2)}</p>
                    </div>
                    <div className="mt-1 text-sm text-gray-500">
                      Ordered by: {order.user.name} ({order.user.email})
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

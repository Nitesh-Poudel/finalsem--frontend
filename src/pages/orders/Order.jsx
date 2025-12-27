import { Link, useParams } from "react-router-dom";
import Navbar from "../../Components/Navbar";
import { IoMdTime } from "react-icons/io";
import { LuCookingPot } from "react-icons/lu";
import { FiPackage } from "react-icons/fi";
import { MdOutlineDone } from "react-icons/md";
import { useCart } from "../../Context/CartContext";
import { useEffect, useState } from "react";
import axios from "axios";

export default function Order() {
  const {
    clearCart,
    recommendedProducts,
    setRecommendedProducts,
    setOrderId,
  } = useCart();

  const { id } = useParams();
  const [activeId, setActiveId] = useState(1);
  const [orderDetails, setOrderDetails] = useState(null);

  const token = localStorage.getItem("token"); // ✅ auth check
  const isAuthenticated = !!token;

  const tax = Number(orderDetails?.total_amount || 0) * 0.1;

  /* ------------------------------------
   * FETCH ORDER (MAIN LOGIC)
   * ------------------------------------ */
  useEffect(() => {
    async function fetchOrder() {
      try {
        clearCart();

        let res;

          const storedUser = localStorage.getItem("user");
          if (!storedUser) {
            // navigate("/login");
            return;
          }

      const user = JSON.parse(storedUser);
        // 🔹 Case 1: User is logged in → use track API
        if (isAuthenticated) {
          res = await axios.get(
            "http://127.0.0.1:8000/api/track/order",
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );
        }

        // 🔹 Case 2: Guest user with order id
        else if (id) {
          setOrderId(id);
          res = await axios.get(
            `http://127.0.0.1:8000/api/order/track`,{
              headers: {
                Authorization: `Bearer ${user.token}`,
              },
            }
          );
        } else {
          return;
        }

        const data = res.data;
        setOrderDetails(data);

        const newActiveId =
          data.status === "queued"
            ? 1
            : data.status === "processing"
            ? 2
            : data.status === "ready"
            ? 3
            : 4;

        setActiveId(newActiveId);
      } catch (error) {
        console.error("Order fetch failed:", error);
      }
    }

    fetchOrder();
  }, [id, isAuthenticated, token]); // ✅ correct dependencies

  /* ------------------------------------
   * FETCH RECOMMENDATIONS
   * ------------------------------------ */
  useEffect(() => {
    async function fetchRecommendedProducts() {
      if (!orderDetails?.order_items?.length) return;

      try {
        const requests = orderDetails.order_items.map((item) =>
          axios.get(
            `http://127.0.0.1:8000/api/products/${item.product_id}/recommendations`
          )
        );

        const responses = await Promise.all(requests);

        const allProducts = responses
          .map((res) =>
            Array.isArray(res.data)
              ? res.data
              : res.data.data || res.data.recommendations || [res.data]
          )
          .flat();

        const uniqueProducts = allProducts.filter(
          (p, i, self) => i === self.findIndex((x) => x.id === p.id)
        );

        setRecommendedProducts(uniqueProducts.slice(0, 5));
      } catch (err) {
        console.error("Recommendation fetch failed:", err);
      }
    }

    fetchRecommendedProducts();
  }, [orderDetails, setRecommendedProducts]);

  const orderStatus = [
    { id: 1, name: "Order Received", logo: <IoMdTime /> },
    { id: 2, name: "Being Prepared", logo: <LuCookingPot /> },
    { id: 3, name: "Ready for Pickup", logo: <FiPackage /> },
    { id: 4, name: "Completed", logo: <MdOutlineDone /> },
  ];

  return (
    <div className="bg-amber-500/5">
      <Navbar backStatus={true} cartStatus={false} />

      <div className="mx-auto rounded-xl w-[1000px]">
        <div className="bg-white shadow-2xl mb-6 p-7 px-10">
          <div className="mb-5 text-amber-500 text-left">
            <h1 className="font-semibold text-3xl">
              {/* Order #{orderDetails?.id} */}
            </h1>
            <p className="text-black/75">Thank you for ordering.</p>
          </div>

          {/* Progress bar */}
          <div className="mb-5">
            <div className="bg-amber-600/10 rounded-2xl h-3">
              <div
                className={`bg-amber-600 h-full rounded-2xl ${
                  activeId === 1
                    ? "w-[25%]"
                    : activeId === 2
                    ? "w-[50%]"
                    : activeId === 3
                    ? "w-[75%]"
                    : "w-full"
                }`}
              />
            </div>
          </div>

          {/* Status icons */}
          <div className="flex justify-between mb-7 border-b pb-6">
            {orderStatus.map((status) => (
              <div
                key={status.id}
                className={`flex flex-col items-center px-10 py-3 rounded-xl ${
                  activeId >= status.id
                    ? "text-amber-500 border-2 border-amber-500 bg-amber-500/10"
                    : "text-black/50"
                }`}
              >
                <p className={activeId >= status.id ? "animate-pulse" : ""}>
                  {status.logo}
                </p>
                <p className="text-[13px]">{status.name}</p>
              </div>
            ))}
          </div>

          {/* Order items */}
          <div className="border-b pb-4">
            <p className="font-semibold text-xl">Order Items</p>
            <ul className="py-4">
              {orderDetails?.order_items?.map((item) => (
                <li
                  key={item.id}
                  className="flex justify-between mb-4 pl-6"
                >
                  <div>
                    <p>{item.product_name}</p>
                    <p className="text-sm text-black/30">
                      Quantity: {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold">Rs {item.grand_total}</p>
                </li>
              ))}
            </ul>
          </div>

          {/* Total */}
          <div className="flex justify-between pt-4">
            <p className="font-semibold text-xl">Total</p>
            <p className="font-semibold text-amber-500 text-2xl">
              Rs {(Number(orderDetails?.total_amount) + tax).toFixed(2)}
            </p>
          </div>
        </div>

        {/* Recommendations */}
        <div>
          <p className="mb-4 text-xl">You may also like</p>
          <ul className="flex gap-4">
            {recommendedProducts.map((product) => (
              <Link key={product.id} to={`/menu/${product.id}`}>
                <li className="shadow-2xl rounded-sm">
                  <img
                    src={
                      product.media
                        ? `http://localhost:8000/storage/${product.media.file_path}`
                        : "/burger.jpg"
                    }
                    className="w-50 h-40"
                    alt={product.name}
                  />
                  <div className="p-2">
                    <p>{product.name}</p>
                    <p className="text-amber-600">Rs {product.price}</p>
                  </div>
                </li>
              </Link>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

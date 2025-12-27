import axios from "axios";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { FiCornerDownRight } from "react-icons/fi";
import { motion, AnimatePresence } from "framer-motion";

export default function Hero() {
  const [offersProduct, setOffersProduct] = useState([]);
  const [currentOrder, setCurrentOrder] = useState(0);
  const [user, setUser] = useState(null);

  const navigate = useNavigate();

  // Decrement slide
  function handleDecreament() {
    setCurrentOrder((order) =>
      order === 0 ? offersProduct.length - 1 : order - 1
    );
  }

  // Increment slide
  function handleIncreament() {
    setCurrentOrder((order) =>
      order === offersProduct.length - 1 ? 0 : order + 1
    );
  }

  // Auto slide every 4s
  useEffect(() => {
    const intervalId = setInterval(() => {
      setCurrentOrder((order) =>
        order === offersProduct.length - 1 ? 0 : order + 1
      );
    }, 4000);

    return () => clearInterval(intervalId);
  }, [offersProduct.length]);

  // Fetch products with offers
  useEffect(() => {
    async function fetchProduct() {
      try {
        const res = await axios.get("http://127.0.0.1:8000/api/products");
        const data = res.data;
        const onlyOffers = data.filter(
          (item) => item.offers && item.offers.length > 0
        );
        setOffersProduct(onlyOffers);
      } catch (e) {
        console.log("Couldn't fetch the offers product");
      }
    }
    fetchProduct();
  }, []);

  // Load user from localStorage
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  // Logout handler
  function handleLogout() {
    localStorage.removeItem("user");
    setUser(null);
  }

  return (
    <div className="relative bg-black w-screen h-screen overflow-hidden text-white">
      {/* Background image with animation */}
      <AnimatePresence mode="wait">
        <motion.img
          key={currentOrder}
          src="/hero-dish.jpg"
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "-100%" }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          className="absolute brightness-50 w-full h-full object-center object-cover"
          alt="background"
        />
      </AnimatePresence>

      {/* Static content overlay */}
      <div className="z-10 relative w-full h-full">
        {/* Top-right login / greeting */}
        <div className="top-4 right-8 absolute flex gap-4 items-center">
          {user ? (
            <>
              <span className="font-semibold">
                Hello, {user.name}!
              </span>
              <button
                onClick={handleLogout}
                className="font-semibold text-red-400 hover:text-red-500"
              >
                Logout
              </button>
            </>
          ) : (
            <Link to="/login">
              <div className="font-semibold cursor-pointer">Login</div>
            </Link>
          )}
        </div>

        {/* Navigation arrows */}
        <div
          className="top-1/2 left-4 absolute text-white text-4xl cursor-pointer"
          onClick={handleDecreament}
        >
          <FaChevronLeft />
        </div>
        <div
          className="top-1/2 right-4 absolute text-white text-4xl cursor-pointer"
          onClick={handleIncreament}
        >
          <FaChevronRight />
        </div>

        {/* Product info */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentOrder}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="top-40 left-40 absolute flex flex-col items-start gap-4 text-2xl max-w-[700px]"
          >
            <h2 className="overflow-x-visible font-extrabold text-8xl">
              {offersProduct[currentOrder]?.name || "Loading..."}
            </h2>
            <p className="w-full font-extralight text-lg">
              {offersProduct[currentOrder]?.description ||
                "Delicious food to satisfy your cravings!"}
            </p>

            {offersProduct[currentOrder]?.offers?.[0]?.offer_kind ===
            "percentage" ? (
              <>
                <p className="font-semibold text-amber-500 text-3xl">
                  Save{" "}
                  {Number(
                    offersProduct[currentOrder]?.offers[0]?.value
                  ).toFixed(0)}
                  % on this {offersProduct[currentOrder]?.name}
                </p>
                <div className="flex justify-center items-end gap-8">
                  <p className="font-bold text-5xl">
                    Rs{" "}
                    {(
                      Number(offersProduct[currentOrder]?.price) -
                      (Number(
                        offersProduct[currentOrder]?.price
                      ) *
                        Number(
                          offersProduct[currentOrder]?.offers[0]?.value
                        )) /
                        100
                    ).toFixed(2)}
                  </p>
                  <p className="text-white/60 text-3xl line-through">
                    Rs {Number(offersProduct[currentOrder]?.price).toFixed(2)}
                  </p>
                </div>
              </>
            ) : offersProduct[currentOrder]?.offers?.[0]?.offer_kind ===
              "buy_get" ? (
              <>
                <p className="font-semibold text-amber-500 text-3xl">
                  Order{" "}
                  {offersProduct[currentOrder]?.offers[0]?.buy_quantity} and
                  get{" "}
                  {offersProduct[currentOrder]?.offers[0]?.get_quantity} free!
                </p>
                <p className="font-bold text-5xl">
                  Rs {Number(offersProduct[currentOrder]?.price)}
                </p>
              </>
            ) : null}

            {/* Buttons */}
            <div className="flex justify-start items-center gap-4 mt-4">
              <Link to={`/menu/${offersProduct[currentOrder]?.id}`}>
                <button className="flex justify-center items-center gap-2 bg-amber-500 px-4 py-2 rounded-2xl text-white text-lg hover:scale-105 transition-all duration-300">
                  <span>Order Now</span>
                  <FiCornerDownRight />
                </button>
              </Link>
              <Link to={"/menu"}>
                <button className="bg-amber-500 px-4 py-2 rounded-2xl text-white text-lg hover:scale-105 transition-all duration-300">
                  Explore Menu
                </button>
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Slide indicators */}
        <div className="bottom-8 left-1/2 absolute flex gap-3 -translate-x-1/2">
          {offersProduct.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentOrder(index)}
              className="group relative cursor-pointer"
              aria-label={`Go to slide ${index + 1}`}
            >
              {currentOrder === index && (
                <motion.div
                  layoutId="activeGlow"
                  className="absolute inset-0 bg-amber-500/30 blur-md rounded-full"
                  transition={{ duration: 0.3 }}
                />
              )}
              <motion.div
                className={`relative w-3 h-3 rounded-full transition-all duration-300 ${
                  currentOrder === index
                    ? "bg-amber-500 scale-100"
                    : "bg-white/40 group-hover:bg-white/60 scale-75"
                }`}
                whileHover={{ scale: 1 }}
                whileTap={{ scale: 0.9 }}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

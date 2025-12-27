import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../Context/CartContext.jsx";
import { MdOutlineLocalOffer, MdLocalFireDepartment } from "react-icons/md";
import { GiHotSpices } from "react-icons/gi";
import { FaLeaf, FaFire, FaGlassMartiniAlt } from "react-icons/fa";
import { toast } from "react-toastify";

export default function FoodCard({ details }) {
  const { addToCart } = useCart();
  const {
    id,
    name,
    price,
    description,
    category,
    food_type,
    stock,
    offers,
    course_type,
    media,
  } = details;
  
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const food = details;
  
  // Ensure price is a number
  const numericPrice = typeof price === 'string' ? parseFloat(price) : Number(price) || 0;
  
  // Calculate discounted price safely
  const discountedPrice = offers?.length > 0 && offers[0]?.offer_kind === "percentage" 
    ? (numericPrice - (numericPrice * Number(offers[0]?.value || 0)) / 100)
    : null;

  // Food type configurations
  const foodTypeConfig = {
    veg: {
      icon: <FaLeaf className="text-green-600" />,
      bg: "bg-gradient-to-r from-green-50 to-emerald-50",
      border: "border-green-200",
      text: "text-green-700",
      label: "Veg"
    },
    "non-veg": {
      icon: <FaFire className="text-red-600" />,
      bg: "bg-gradient-to-r from-red-50 to-rose-50",
      border: "border-red-200",
      text: "text-red-700",
      label: "Non-Veg"
    },
    drinks: {
      icon: <FaGlassMartiniAlt className="text-blue-600" />,
      bg: "bg-gradient-to-r from-blue-50 to-cyan-50",
      border: "border-blue-200",
      text: "text-blue-700",
      label: "Drink"
    }
  };

  // Course type colors
  const courseTypeColors = {
    starter: "bg-gradient-to-r from-amber-100 to-orange-100 text-amber-800 border-amber-200",
    main: "bg-gradient-to-r from-rose-100 to-pink-100 text-rose-800 border-rose-200",
    dessert: "bg-gradient-to-r from-violet-100 to-purple-100 text-violet-800 border-violet-200",
    drink: "bg-gradient-to-r from-sky-100 to-cyan-100 text-sky-800 border-sky-200"
  };

  const currentFoodType = foodTypeConfig[food_type] || foodTypeConfig.drinks;
  const currentCourseType = courseTypeColors[course_type] || courseTypeColors.main;

  function truncateText(text, maxLength) {
    if (!text) return "";
    return text.length > maxLength ? text.slice(0, maxLength) + "..." : text;
  }

  const handleImageError = () => {
    setImageError(true);
  };

  // Format price safely
  const formatPrice = (value) => {
    const num = typeof value === 'number' ? value : parseFloat(value) || 0;
    return num.toFixed(2);
  };

  return (
    <div 
      className="group relative flex flex-col bg-white shadow-lg hover:shadow-2xl border border-gray-100 rounded-2xl w-full max-w-[400px] h-[500px] overflow-hidden transition-all duration-500 hover:-translate-y-2"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Image Container with proper aspect ratio */}
      <div className="relative h-64 w-full overflow-hidden">
        <Link to={`/menu/${id}`}>
          <div className="relative h-full w-full">
            {!imageError ? (
              <img
                src={
                  media
                    ? `http://localhost:8000/storage/${media.file_path}`
                    : "/burger.jpg"
                }
                alt={name}
                className={`w-full h-full object-cover transition-all duration-700 ${
                  isHovered ? 'scale-110' : 'scale-100'
                }`}
                onError={handleImageError}
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center">
                <GiHotSpices className="w-16 h-16 text-amber-400" />
              </div>
            )}
            
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
          </div>
        </Link>

        {/* Badges Container */}
        <div className="absolute top-3 left-3 right-3 flex justify-between items-start">
          {/* Course Type Badge */}
          <div className={`px-3 py-1.5 rounded-full font-semibold text-xs border ${currentCourseType} backdrop-blur-sm`}>
            {course_type?.charAt(0).toUpperCase() + course_type?.slice(1) || "Food"}
          </div>

          {/* Offer Badge */}
          {offers?.length >= 1 && (
            <div className="flex flex-col items-end gap-1">
              {offers[0]?.offer_kind === "percentage" ? (
                <div className="flex items-center gap-1 bg-gradient-to-r from-red-500 to-pink-500 px-3 py-1.5 rounded-full font-semibold text-xs text-white shadow-lg animate-pulse">
                  <MdOutlineLocalOffer className="w-4 h-4" />
                  <span>{Number(offers[0]?.value || 0).toFixed(0)}% OFF</span>
                </div>
              ) : offers[0]?.offer_kind === "buy_x_get_y" ? (
                <div className="flex items-center gap-1 bg-gradient-to-r from-purple-500 to-indigo-500 px-3 py-1.5 rounded-full font-semibold text-xs text-white shadow-lg animate-pulse">
                  <MdLocalFireDepartment className="w-4 h-4" />
                  <span>Buy {offers[0]?.buy_quantity || 1} Get {offers[0]?.get_quantity || 1}</span>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Low Stock Warning */}
        {stock < 5 && stock > 0 && (
          <div className="absolute bottom-3 left-3">
            <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1.5 rounded-full font-medium text-xs text-white shadow-lg">
              Only {stock} left!
            </div>
          </div>
        )}

        {/* Out of Stock Overlay */}
        {stock === 0 && (
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center">
            <div className="bg-white/90 px-6 py-3 rounded-xl font-bold text-gray-800 text-lg">
              Out of Stock
            </div>
          </div>
        )}
      </div>

      {/* Content Container */}
      <div className="flex flex-col flex-1 p-5">
        {/* Title */}
        <Link to={`/menu/${id}`}>
          <h3 className="font-bold text-xl text-gray-800 mb-2 group-hover:text-amber-600 transition-colors duration-300 line-clamp-1">
            {name || "Food Item"}
          </h3>
        </Link>

        {/* Description */}
        <p className="text-gray-600 text-sm mb-4 line-clamp-2 flex-1">
          {truncateText(description, 80)}
        </p>

        {/* Tags Container */}
        <div className="flex flex-wrap gap-2 mb-4">
          {/* Category */}
          <div className={`px-3 py-1.5 rounded-full ${currentFoodType.bg} ${currentFoodType.border} border ${currentFoodType.text} text-xs font-medium`}>
            {category?.name || "Uncategorized"}
          </div>

          {/* Food Type */}
          <div className={`px-3 py-1.5 rounded-full ${currentFoodType.bg} ${currentFoodType.border} border ${currentFoodType.text} text-xs font-medium flex items-center gap-1.5`}>
            {currentFoodType.icon}
            {currentFoodType.label}
          </div>

          {/* Spicy Badge (if applicable) */}
          {name?.toLowerCase().includes('spicy') && (
            <div className="px-3 py-1.5 rounded-full bg-gradient-to-r from-orange-50 to-red-50 border border-orange-200 text-orange-700 text-xs font-medium flex items-center gap-1.5">
              <GiHotSpices className="w-3.5 h-3.5" />
              Spicy
            </div>
          )}
        </div>

        {/* Price and Action Container */}
        <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100">
          {/* Price Section */}
          <div className="flex flex-col">
            {discountedPrice ? (
              <>
                <span className="text-gray-400 text-sm line-through">Rs {formatPrice(numericPrice)}</span>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-2xl text-gray-800">
                    Rs {formatPrice(discountedPrice)}
                  </span>
                  <span className="bg-gradient-to-r from-green-100 to-emerald-100 text-green-700 px-2 py-0.5 rounded-md text-xs font-bold">
                    SAVE {formatPrice(numericPrice - discountedPrice)}
                  </span>
                </div>
              </>
            ) : (
              <span className="font-bold text-2xl text-gray-800">Rs {formatPrice(numericPrice)}</span>
            )}
          </div>

          {/* Add to Cart Button */}
          <button
            disabled={stock === 0}
            onClick={() => {
              if (stock > 0) {
                addToCart(food);
                toast.success(`${name} added to cart!`);
              }
            }}
            className={`px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-300 transform hover:scale-105 active:scale-95 ${
              stock === 0 
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-lg hover:shadow-xl'
            }`}
          >
            {stock === 0 ? 'Out of Stock' : 'Add to Cart'}
          </button>
        </div>
      </div>

      {/* Hover Effect Border */}
      <div className={`absolute inset-0 border-2 border-transparent rounded-2xl transition-all duration-500 pointer-events-none ${
        isHovered ? 'border-amber-400/30' : ''
      }`}></div>
    </div>
  );
}
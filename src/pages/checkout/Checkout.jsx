import { useEffect, useState } from "react";
import { LuUtensilsCrossed, LuMapPin, LuNavigation } from "react-icons/lu";
import { GoHash } from "react-icons/go";
import { LuFileText } from "react-icons/lu";
import { FaRegCreditCard } from "react-icons/fa6";
import { LuCreditCard, LuPhone } from "react-icons/lu";
import { LuWallet } from "react-icons/lu";
import { LuShoppingBag } from "react-icons/lu";
import { GiMoneyStack } from "react-icons/gi";
import { FaLocationDot, FaLocationArrow } from "react-icons/fa6";
import { FaHome, FaCity, FaMapMarkerAlt } from "react-icons/fa";
import { useCart } from "../../Context/CartContext";
import Navbar from "../../Components/Navbar";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function Checkout() {
  const { cartItem, recommendedProducts, setRecommendedProducts, clearCart } = useCart();
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [orderType, setOrderType] = useState("dine-in");
  const [tableNumber, setTableNumber] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [locationLoading, setLocationLoading] = useState(false);
  
  // Nepali delivery form state
  const [deliveryAddress, setDeliveryAddress] = useState({
    wardNumber: "",
    tole: "",
    city: "Kathmandu",
    district: "Kathmandu",
    province: "Bagmati",
    landmark: "",
    phone: ""
  });
  
  // Common Kathmandu toles/areas
  const kathmanduToles = [
    "Thamel", "Durbar Marg", "New Road", "Asan", "Indra Chowk", "Basantapur",
    "Lazimpat", "Boudha", "Patan", "Bhaktapur", "Koteshwor", "Kalanki",
    "Baneshwor", "Gongabu", "Samakhusi", "Swayambhu", "Chabahil", "Kapan",
    "Budhanilkantha", "Tokha", "Gokarna", "Jawalakhel", "Pulchowk", "Kupondole",
    "Maharajgunj", "Lainchaur", "Dillibazar", "Putalisadak", "Kamalpokhari",
    "Babar Mahal", "Tripureshwor", "Teku", "Kalimati", "Bhatbhateni"
  ];
  
  // Common Nepali cities and districts (Kathmandu only for now)
  const nepaliCities = ["Kathmandu"];
  const nepaliDistricts = ["Kathmandu"];
  const nepaliProvinces = ["Bagmati"];
  
  // Location state
  const [userLocation, setUserLocation] = useState({
    latitude: null,
    longitude: null,
    accuracy: null
  });
  const [useCurrentLocation, setUseCurrentLocation] = useState(false);
  const [locationError, setLocationError] = useState("");

  const navigate = useNavigate();

  const subtotal = cartItem?.reduce((total, item) => {
    const priceToUse = item.discountedPrice ?? item.price;
    return total + priceToUse * item.quantity;
  }, 0) || 0;

  const tax = subtotal * 0.1;
  const deliveryFee = orderType === "remote-delivery" ? 100 : 0; // Rs 100 delivery fee
  const total = subtotal + tax + deliveryFee;

  // Fetch recommended products for cart items
  useEffect(() => {
    async function fetchRecommendedProducts() {
      if (cartItem.length === 0) return;

      try {
        const promises = cartItem.map((item) =>
          axios.get(`http://127.0.0.1:8000/api/products/${item.id}/recommendations`)
        );
        const results = await Promise.all(promises);

        const allRecommendations = results
          .map((res) => Array.isArray(res.data) ? res.data : res.data.recommendations || res.data.data || [res.data])
          .flat();

        const uniqueRecommendations = allRecommendations.filter(
          (product, index, self) =>
            index === self.findIndex((p) => p.id === product.id)
        );

        setRecommendedProducts(uniqueRecommendations.slice(0, 5));
      } catch (error) {
        console.error("Error fetching recommendations:", error);
      }
    }

    fetchRecommendedProducts();
  }, [cartItem, setRecommendedProducts]);

  // Get current location
  const getCurrentLocation = () => {
    setLocationLoading(true);
    setLocationError("");
    
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser");
      setLocationLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        setUserLocation({
          latitude,
          longitude,
          accuracy
        });
        setUseCurrentLocation(true);
        setLocationLoading(false);
        setLocationError("");
      },
      (error) => {
        let errorMessage = "Unable to retrieve your location";
        switch(error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "Location permission denied. Please enable location services.";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = "Location information unavailable.";
            break;
          case error.TIMEOUT:
            errorMessage = "Location request timed out.";
            break;
        }
        setLocationError(errorMessage);
        setLocationLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  // Handle order placement
  async function handlePlaceOrder(e) {
    e.preventDefault();
    setErrorMessage("");

    // Frontend validation based on order type
    if (orderType === "dine-in" && !tableNumber) {
      setErrorMessage("Please enter a table number for dine-in orders.");
      return;
    }

    if (orderType === "remote-delivery") {
      // Validate delivery address for Nepali system
      if (!useCurrentLocation) {
        if (!deliveryAddress.wardNumber.trim() || !deliveryAddress.tole.trim() || 
            !deliveryAddress.city.trim() || !deliveryAddress.district.trim() || 
            !deliveryAddress.province.trim() || !deliveryAddress.phone.trim()) {
          setErrorMessage("Please fill all required delivery address fields or use current location.");
          return;
        }
        
        // Validate phone number (Nepali phone number: 98XXXXXXXX)
        const phoneRegex = /^(98|97|96)[0-9]{8}$/;
        const cleanedPhone = deliveryAddress.phone.replace(/\D/g, '');
        if (!phoneRegex.test(cleanedPhone)) {
          setErrorMessage("Please enter a valid 10-digit Nepali phone number starting with 98, 97, or 96.");
          return;
        }
        
        // Validate only Kathmandu is selected
        if (deliveryAddress.city !== "Kathmandu" || deliveryAddress.district !== "Kathmandu") {
          setErrorMessage("Currently, we only deliver within Kathmandu valley. Please select Kathmandu for city and district.");
          return;
        }
      }
      
      if (useCurrentLocation && (!userLocation.latitude || !userLocation.longitude)) {
        setErrorMessage("Unable to get your current location. Please enter address manually.");
        return;
      }
    }

    if (!paymentMethod) {
      setErrorMessage("Please select a payment method.");
      return;
    }

    try {
      setLoading(true);

      const userData = JSON.parse(localStorage.getItem("user"));
      const token = userData?.token;

      const config = token ? {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      } : {};

      // Prepare order data
      const orderData = {
        table_number: orderType === "dine-in" ? parseInt(tableNumber) : null,
        order_type: orderType,
        payment_method: paymentMethod,
        special_instructions: specialInstructions,
        items: cartItem.map((item) => ({
          product_id: item.id || item.product_id,
          quantity: item.quantity || 1,
        })),
      };

      // Add delivery info if remote delivery
      if (orderType === "remote-delivery") {
        orderData.delivery_info = {
          use_current_location: useCurrentLocation,
          ...(useCurrentLocation ? {
            latitude: userLocation.latitude,
            longitude: userLocation.longitude,
            accuracy: userLocation.accuracy
          } : {
            ward_number: deliveryAddress.wardNumber,
            tole: deliveryAddress.tole,
            city: deliveryAddress.city,
            district: deliveryAddress.district,
            province: deliveryAddress.province,
            landmark: deliveryAddress.landmark,
            phone: deliveryAddress.phone
          })
        };
      }

      const res = await axios.post("http://127.0.0.1:8000/api/orders", orderData, config);

      clearCart();
      navigate(`/order/${res.data.order_id}`);
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        setErrorMessage(err.response.data.message);
      } else {
        setErrorMessage("Failed to place order. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  // Handle delivery address change
  const handleAddressChange = (field, value) => {
    setDeliveryAddress(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <>
      <Navbar backStatus={true} cartStatus={false} />
      <div className="bg-amber-100/10 px-15 min-h-screen">
        <div className="mx-auto px-4 max-w-5xl container">
          {/* Header */}
          <div className="mb-8">
            <h1 className="mb-2 font-bold text-foreground text-3xl">Checkout</h1>
            <p className="text-muted-foreground text-sm">
              Complete your order in a few simple steps
            </p>
          </div>

          <form onSubmit={handlePlaceOrder} className="mb-8">
            <div className="gap-8 grid lg:grid-cols-3">
              {/* Main Form */}
              <div className="space-y-6 lg:col-span-2">
                {/* Order Details */}
                <div className="bg-card bg-white shadow-sm p-6 border border-black/30 rounded-xl">
                  <div className="flex items-center gap-2 mb-2">
                    <LuUtensilsCrossed className="w-5 h-5 text-amber-500" />
                    <h2 className="font-semibold text-card-foreground text-xl">Order Details</h2>
                  </div>

                  {/* Order Type */}
                  <div className="mb-4">
                    <label className="py-4 font-medium text-sm">Order Type</label>
                    <div className="gap-4 grid md:grid-cols-3">
                      <label className="flex items-center space-x-3 hover:bg-muted/50 px-4 py-2 border border-black/30 rounded-lg transition-colors cursor-pointer">
                        <input
                          type="radio"
                          name="orderType"
                          value="dine-in"
                          checked={orderType === "dine-in"}
                          onChange={(e) => setOrderType(e.target.value)}
                          className="w-4 h-4 text-primary accent-primary"
                        />
                        <span className="flex-1 text-foreground">Dine In</span>
                      </label>
                      <label className="flex items-center space-x-3 hover:bg-muted/50 px-4 py-2 border border-black/30 rounded-lg transition-colors cursor-pointer">
                        <input
                          type="radio"
                          name="orderType"
                          value="takeaway"
                          checked={orderType === "takeaway"}
                          onChange={(e) => setOrderType(e.target.value)}
                          className="w-4 h-4 text-primary accent-primary"
                        />
                        <span className="flex-1 text-foreground">Takeaway</span>
                      </label>
                      <label className="flex items-center space-x-3 hover:bg-muted/50 px-4 py-2 border border-black/30 rounded-lg transition-colors cursor-pointer">
                        <input
                          type="radio"
                          name="orderType"
                          value="remote-delivery"
                          checked={orderType === "remote-delivery"}
                          onChange={(e) => setOrderType(e.target.value)}
                          className="w-4 h-4 text-primary accent-primary"
                        />
                        <span className="flex-1 text-foreground">Home Delivery</span>
                      </label>
                    </div>
                    
                    {/* Service Area Notice */}
                    {orderType === "remote-delivery" && (
                      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-blue-700 text-sm font-medium">
                          <span className="text-blue-600">📍 Service Area:</span> Currently delivering only within Kathmandu Valley
                        </p>
                        <p className="text-blue-600 text-xs mt-1">
                          We cover all major areas including Thamel, New Road, Boudha, Patan, and more.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Table Number for dine-in */}
                  {orderType === "dine-in" && (
                    <div className="space-y-2">
                      <label htmlFor="tableNumber" className="font-medium text-foreground text-sm">
                        Table Number
                      </label>
                      <div className="relative">
                        <GoHash className="top-1/2 left-3 absolute w-3 h-3 text-muted-foreground -translate-y-1/2" />
                        <input
                          id="tableNumber"
                          type="text"
                          placeholder="e.g., 12"
                          value={tableNumber}
                          onChange={(e) => setTableNumber(e.target.value)}
                          className={`bg-background py-2 pr-3 pl-10 border border-black/30 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-ring text-foreground placeholder:text-muted-foreground transition-all ${
                            errorMessage.includes("table number") ? "border-red-500" : ""
                          }`}
                        />
                      </div>
                    </div>
                  )}

                  {/* Delivery Address for remote delivery - Nepali System */}
                  {orderType === "remote-delivery" && (
                    <div className="space-y-4 mt-4">
                      <div className="flex items-center gap-2 mb-2">
                        <FaLocationDot className="w-5 h-5 text-amber-500" />
                        <h3 className="font-medium text-card-foreground text-lg">Delivery Address (Kathmandu Only)</h3>
                      </div>

                      {/* Current Location Option */}
                      <div className="mb-4">
                        <label className="flex items-center space-x-3 hover:bg-muted/50 p-4 border border-black/30 rounded-lg transition-colors cursor-pointer">
                          <input
                            type="checkbox"
                            checked={useCurrentLocation}
                            onChange={(e) => {
                              setUseCurrentLocation(e.target.checked);
                              if (e.target.checked) {
                                getCurrentLocation();
                              }
                            }}
                            className="w-4 h-4 text-primary accent-primary"
                          />
                          <div className="flex-1">
                            <span className="text-foreground font-medium">Use Current Location</span>
                            <p className="text-muted-foreground text-sm">We'll use your GPS location for delivery</p>
                          </div>
                        </label>
                        
                        {locationLoading && (
                          <p className="text-sm text-blue-600 mt-2">Getting your location...</p>
                        )}
                        
                        {locationError && (
                          <p className="text-sm text-red-600 mt-2">{locationError}</p>
                        )}
                        
                        {useCurrentLocation && userLocation.latitude && (
                          <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                            <p className="text-green-700 text-sm">
                              <LuNavigation className="inline w-4 h-4 mr-1" />
                              Location captured successfully! Coordinates will be sent securely.
                            </p>
                            <p className="text-green-600 text-xs mt-1">
                              (Lat: {userLocation.latitude.toFixed(6)}, Lng: {userLocation.longitude.toFixed(6)})
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Nepali Address Form (only if not using current location) */}
                      {!useCurrentLocation && (
                        <div className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label htmlFor="wardNumber" className="font-medium text-foreground text-sm">
                                Ward Number *
                              </label>
                              <div className="relative">
                                <FaHome className="top-1/2 left-3 absolute w-4 h-4 text-muted-foreground -translate-y-1/2" />
                                <input
                                  id="wardNumber"
                                  type="text"
                                  placeholder="e.g., Ward 5"
                                  value={deliveryAddress.wardNumber}
                                  onChange={(e) => handleAddressChange('wardNumber', e.target.value)}
                                  className="bg-background py-2 pr-3 pl-10 border border-black/30 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-ring text-foreground placeholder:text-muted-foreground transition-all"
                                  required={!useCurrentLocation}
                                />
                              </div>
                            </div>
                            
                            <div className="space-y-2">
                              <label htmlFor="tole" className="font-medium text-foreground text-sm">
                                Tole/Area *
                              </label>
                              <div className="relative">
                                <FaMapMarkerAlt className="top-1/2 left-3 absolute w-4 h-4 text-muted-foreground -translate-y-1/2" />
                                <select
                                  id="tole"
                                  value={deliveryAddress.tole}
                                  onChange={(e) => handleAddressChange('tole', e.target.value)}
                                  className="bg-background py-2 pr-3 pl-10 border border-black/30 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-ring text-foreground transition-all appearance-none"
                                  required={!useCurrentLocation}
                                >
                                  <option value="">Select your area</option>
                                  <option disabled className="text-gray-400 font-medium">-- Popular Areas --</option>
                                  {kathmanduToles.slice(0, 8).map(tole => (
                                    <option key={tole} value={tole}>{tole}</option>
                                  ))}
                                  <option disabled className="text-gray-400 font-medium">-- All Areas --</option>
                                  {kathmanduToles.map(tole => (
                                    <option key={tole} value={tole}>{tole}</option>
                                  ))}
                                </select>
                              </div>
                              <p className="text-xs text-gray-500">Select your area from the list or type below</p>
                            </div>
                          </div>
                          
                          {/* Manual Tole Input for custom entry */}
                          {!kathmanduToles.includes(deliveryAddress.tole) && deliveryAddress.tole && (
                            <div className="space-y-2">
                              <label htmlFor="customTole" className="font-medium text-foreground text-sm">
                                Enter your specific area/location *
                              </label>
                              <div className="relative">
                                <FaMapMarkerAlt className="top-1/2 left-3 absolute w-4 h-4 text-muted-foreground -translate-y-1/2" />
                                <input
                                  id="customTole"
                                  type="text"
                                  placeholder="e.g., Street name, building, specific location"
                                  value={deliveryAddress.tole}
                                  onChange={(e) => handleAddressChange('tole', e.target.value)}
                                  className="bg-background py-2 pr-3 pl-10 border border-black/30 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-ring text-foreground placeholder:text-muted-foreground transition-all"
                                  required={!useCurrentLocation}
                                />
                              </div>
                            </div>
                          )}
                          
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label htmlFor="city" className="font-medium text-foreground text-sm">
                                City/Municipality *
                              </label>
                              <div className="relative">
                                <FaCity className="top-1/2 left-3 absolute w-4 h-4 text-muted-foreground -translate-y-1/2" />
                                <select
                                  id="city"
                                  value={deliveryAddress.city}
                                  onChange={(e) => handleAddressChange('city', e.target.value)}
                                  className="bg-background py-2 pr-3 pl-10 border border-black/30 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-ring text-foreground transition-all appearance-none"
                                  required={!useCurrentLocation}
                                  disabled
                                >
                                  <option value="Kathmandu">Kathmandu</option>
                                </select>
                              </div>
                              <p className="text-xs text-gray-500">Currently serving only Kathmandu</p>
                            </div>
                            
                            <div className="space-y-2">
                              <label htmlFor="district" className="font-medium text-foreground text-sm">
                                District *
                              </label>
                              <select
                                id="district"
                                value={deliveryAddress.district}
                                onChange={(e) => handleAddressChange('district', e.target.value)}
                                className="bg-background py-2 px-4 border border-black/30 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-ring text-foreground transition-all"
                                required={!useCurrentLocation}
                                disabled
                              >
                                <option value="Kathmandu">Kathmandu</option>
                              </select>
                            </div>
                          </div>
                          
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label htmlFor="province" className="font-medium text-foreground text-sm">
                                Province *
                              </label>
                              <select
                                id="province"
                                value={deliveryAddress.province}
                                onChange={(e) => handleAddressChange('province', e.target.value)}
                                className="bg-background py-2 px-4 border border-black/30 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-ring text-foreground transition-all"
                                required={!useCurrentLocation}
                                disabled
                              >
                                <option value="Bagmati">Bagmati</option>
                              </select>
                            </div>
                            
                            <div className="space-y-2">
                              <label htmlFor="phone" className="font-medium text-foreground text-sm">
                                Phone Number *
                              </label>
                              <div className="relative">
                                <LuPhone className="top-1/2 left-3 absolute w-4 h-4 text-muted-foreground -translate-y-1/2" />
                                <input
                                  id="phone"
                                  type="tel"
                                  placeholder="98XXXXXXXX"
                                  value={deliveryAddress.phone}
                                  onChange={(e) => handleAddressChange('phone', e.target.value)}
                                  className="bg-background py-2 pr-3 pl-10 border border-black/30 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-ring text-foreground placeholder:text-muted-foreground transition-all"
                                  required={!useCurrentLocation}
                                />
                              </div>
                              <p className="text-xs text-gray-500">Enter 10-digit Nepali number (starts with 98, 97, or 96)</p>
                            </div>
                          </div>
                          
                          <div className="space-y-2">
                            <label htmlFor="landmark" className="font-medium text-foreground text-sm">
                              Landmark / Additional Instructions (Optional)
                            </label>
                            <textarea
                              id="landmark"
                              placeholder="e.g., Near Maitighar Mandala, Red building, 3rd floor, House name..."
                              rows={2}
                              value={deliveryAddress.landmark}
                              onChange={(e) => handleAddressChange('landmark', e.target.value)}
                              className="bg-background py-2 px-4 border border-black/30 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-ring text-foreground placeholder:text-muted-foreground transition-all resize-none"
                            />
                            <p className="text-xs text-gray-500">This helps our delivery rider find you easily</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Special Instructions */}
                  <div className="space-y-2 mt-4">
                    <label htmlFor="specialInstructions" className="font-medium text-foreground text-sm">
                      Special Instructions (Optional)
                    </label>
                    <div className="relative">
                      <LuFileText className="top-3 left-3 absolute w-4 h-4 text-muted-foreground" />
                      <textarea
                        id="specialInstructions"
                        placeholder="Any dietary preferences, allergies, or special requests..."
                        rows={2}
                        value={specialInstructions}
                        onChange={(e) => setSpecialInstructions(e.target.value)}
                        className="bg-background py-2 pr-3 pl-10 border border-black/30 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-ring text-foreground placeholder:text-muted-foreground transition-all resize-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Payment Method */}
              
              
                 
                <div className="bg-card bg-white shadow-sm p-6 border border-black/30 rounded-xl mt-4">
                        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-blue-700 text-sm font-medium">
                          <span className="text-blue-600">💵 Payment Method:</span> Currently only Cash on Delivery is available
                        </p>
                     
                      </div>
                  <div className="flex items-center gap-2 mb-4">
                    <FaRegCreditCard className="w-5 h-5 text-amber-500" />
                    <h2 className="font-medium text-card-foreground text-xl">Payment Method</h2>
                  </div>

                  <div className="space-y-3">
                    <label className="flex items-center space-x-3 hover:bg-muted/50 p-4 border border-black/30 rounded-lg transition-colors cursor-pointer">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="cash"
                        checked={paymentMethod === "cash"}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="w-4 h-4 text-primary accent-primary"
                      />
                      <GiMoneyStack className="w-5 h-5 text-primary" />
                      <span className="flex-1 text-foreground">Cash on Delivery</span>
                    </label>

                    {/* <label className="flex items-center space-x-3 hover:bg-muted/50 p-4 border border-black/30 rounded-lg transition-colors cursor-pointer">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="esewa"
                        checked={paymentMethod === "esewa"}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="w-4 h-4 text-primary accent-primary"
                      />
                      <LuWallet className="w-5 h-5 text-primary" />
                      <span className="flex-1 text-foreground">eSewa</span>
                    </label> */}

                    {/* <label className="flex items-center space-x-3 hover:bg-muted/50 p-4 border border-black/30 rounded-lg transition-colors cursor-pointer">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="khalti"
                        checked={paymentMethod === "khalti"}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="w-4 h-4 text-primary accent-primary"
                      />
                      <LuCreditCard className="w-5 h-5 text-primary" />
                      <span className="flex-1 text-foreground">Khalti</span>
                    </label> */}
                  </div>
                </div>
              </div>

              {/* Order Summary */}
              <div className="lg:col-span-1">
                <div className="top-8 sticky bg-card bg-white shadow-sm p-6 border border-black/30 rounded-xl">
                  <div className="flex items-center gap-2 mb-4">
                    <LuShoppingBag className="w-5 h-5 text-amber-500" />
                    <h2 className="font-medium text-card-foreground text-xl">Order Summary</h2>
                  </div>

                  <div className="space-y-4 mb-4 h-32 overflow-y-scroll scrollbar-hide">
                    {cartItem.map((item) => (
                      <div key={item.id} className="flex gap-3">
                        <div className="flex justify-center items-center bg-black/10 rounded-lg w-12 h-12 text-2xl">
                          <img
                            src={
                              item.media
                                ? `http://localhost:8000/storage/${item.media.file_path}`
                                : "/burger.jpg"
                            }
                            alt={item.name}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-sm truncate">{item.name}</h3>
                          <p className="text-[13px] text-muted-foreground">
                            Qty: {item.quantity + (item.freeQuantity || 0)}
                          </p>
                        </div>
                        <div className="font-medium text-primary text-sm">
                          Rs {item.discountedPrice
                            ? (item.discountedPrice * item.quantity).toFixed(2)
                            : (item.price * item.quantity).toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>

                  <hr className="my-4 border-black/30" />

                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-black/30 text-sm">
                      <span>Subtotal</span>
                      <span>Rs {subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-black/30 text-sm">
                      <span>VAT (10%)</span>
                      <span>Rs {tax.toFixed(2)}</span>
                    </div>
                    {orderType === "remote-delivery" && (
                      <>
                        <div className="flex justify-between text-black/30 text-sm">
                          <span>Delivery Fee</span>
                          <span>Rs {deliveryFee.toFixed(2)}</span>
                        </div>
                        <div className="pt-2 border-t border-gray-200">
                          <p className="text-xs text-green-600">
                            <span className="font-medium">Free delivery</span> on orders above Rs 500
                          </p>
                        </div>
                      </>
                    )}
                  </div>

                  <hr className="my-4 border-black/30" />

                  <div className="flex justify-between mb-4 font-semibold text-xl">
                    <span className="text-foreground">Total</span>
                    <span className="text-primary">Rs {total.toFixed(2)}</span>
                  </div>

                  <div className="mb-4">
                    <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 p-3 rounded-lg">
                      <LuMapPin className="w-4 h-4" />
                      {orderType === "remote-delivery" ? (
                        <span>Home Delivery - 45-60 min estimated</span>
                      ) : orderType === "takeaway" ? (
                        <span>Takeaway - Ready in 20-30 min</span>
                      ) : (
                        <span>Dine In - Served at your table</span>
                      )}
                    </div>
                    {orderType === "remote-delivery" && (
                      <div className="mt-2 text-xs text-gray-600">
                        <p className="flex items-center gap-1">
                          <span className="text-green-600">✓</span> Currently serving Kathmandu only
                        </p>
                        <p className="flex items-center gap-1">
                          <span className="text-green-600">✓</span> Contactless delivery available
                        </p>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className={`bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-lg rounded-lg w-full h-12 font-semibold text-white transition-all cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed ${
                      loading ? "animate-pulse" : "hover:shadow-xl"
                    }`}
                  >
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Processing Order...
                      </span>
                    ) : (
                      `Place Order - Rs ${total.toFixed(2)}`
                    )}
                  </button>

                  {/* Error Message */}
                  {errorMessage && (
                    <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-red-600 text-sm text-center">{errorMessage}</p>
                    </div>
                  )}

                  <p className="mt-4 text-muted-foreground text-xs text-center">
                    By placing your order, you agree to our terms and conditions
                  </p>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
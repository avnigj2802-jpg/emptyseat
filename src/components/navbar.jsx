
function Navbar() {
  return (
    <nav className="flex items-center justify-between px-10 py-5 bg-white shadow-sm">

      {/* Website Logo */}
      <h1 className="text-2xl font-bold text-blue-600">
        EmptySeat
      </h1>

      {/* Navigation Links */}
      <div className="flex items-center gap-8">
        <a href="#" className="text-gray-600 hover:text-blue-600">
          Home
        </a>

        <a href="#" className="text-gray-600 hover:text-blue-600">
          Explore
        </a>

        <a href="#" className="text-gray-600 hover:text-blue-600">
          My Bookings
        </a>
      </div>

      {/* Authentication Buttons */}
      <div className="flex items-center gap-4">
        <button className="text-gray-700 font-medium">
          Login
        </button>

        <button className="bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700">
          Sign Up
        </button>
      </div>

    </nav>
  );
}

export default Navbar;

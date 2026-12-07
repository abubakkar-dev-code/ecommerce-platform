import { FiLayers } from "react-icons/fi";
import { Link } from "react-router-dom";

export default function Wordmark() {
  return <Link to="/" className="store-wordmark">
    <span className="store-mark"><FiLayers aria-hidden="true" /></span>Nexora
  </Link>;
}

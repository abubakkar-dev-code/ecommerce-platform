import { FiArrowLeft } from "react-icons/fi";
import { useNavigate } from "react-router-dom";

export default function BackButton({ fallbackTo, className = "" }: {
  fallbackTo: string;
  className?: string;
}) {
  const navigate = useNavigate();

  const goBack = () => {
    // BrowserRouter starts at index zero on a fresh entry, even if the tab has older history.
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(fallbackTo, { replace: true });
  };

  return <button type="button" onClick={goBack} className={`store-link ${className}`}>
    <FiArrowLeft aria-hidden="true" /> Back
  </button>;
}

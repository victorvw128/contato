const StarIcon = ({ filled, onClick, interactive }) => (
  <svg 
    onClick={onClick}
    style={{ 
      width: '22px', 
      height: '22px', 
      cursor: interactive ? 'pointer' : 'default', 
      transition: 'transform 0.2s, fill 0.2s',
      transform: interactive && filled ? 'scale(1.15)' : 'scale(1)'
    }}
    viewBox="0 0 24 24" 
    fill={filled ? "#FFD700" : "none"} 
    stroke={filled ? "#FFD700" : "#8888aa"} 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);
export default StarIcon;
import React from 'react';

interface SchoolCrestProps {
  className?: string;
  monochrome?: boolean;
}

export const SCHOOL_LOGO_SRC =
  '/assets/aistudio/Logo-YPIA-2481px_19d894c5.png';

export const SchoolCrest: React.FC<SchoolCrestProps> = ({
  className = 'w-10 h-10',
  monochrome = false,
}) => {
  return (
    <img
      src={SCHOOL_LOGO_SRC}
      alt="Logo Yayasan Pesantren Islam Al Azhar — SMP Islam Al Azhar 6 Bekasi"
      className={`${className} object-contain ${
        monochrome ? '' : 'rounded-full bg-white p-0.5 shadow-xs'
      }`}
    />
  );
};

import { type ReactNode } from 'react';

interface NavItemProps {
    icon: ReactNode;
    label: string;
    onClick?: () => void;
    isActive?: boolean;
}

export const NavItem = ({ icon, label, onClick, isActive = false }: NavItemProps) => (
    <button
        onClick={onClick}
        className={`w-full flex items-center gap-2 px-3 py-2 text-black rounded-lg text-sm cursor-pointer transition ${isActive ? 'bg-[#f4f4f5]' : 'hover:bg-gray-100'}`}>
        {icon}
        {label}
    </button>
);

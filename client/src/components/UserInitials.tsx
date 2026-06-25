type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface UserInitialsProps {
    initials: string;
    size: AvatarSize;
    className?: string;
}

const sizeClasses: Record<AvatarSize, string> = {
    xs: 'h-4 w-4 text-[7px]',
    sm: 'h-5 w-5 text-[8px]',
    md: 'h-6 w-6 text-[9px]',
    lg: 'h-7 w-7 text-[10px]',
    xl: 'h-8 w-8 text-[11px]',
};

const UserInitials = ({ initials, size = 'sm', className = '' }: UserInitialsProps) => (
    <div
        className={`flex shrink-0 items-center justify-center rounded-full bg-gray-200 font-semibold text-gray-800 text-center ${sizeClasses[size]} ${className}`}
    >
        {initials}
    </div>
);

export default UserInitials;

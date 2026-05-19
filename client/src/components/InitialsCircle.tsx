const InitialsCircle = ({ initials }: { initials: string }) => (
    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-200 text-center text-[11px] font-semibold text-gray-800">
        {initials}
    </div>
);

export default InitialsCircle;

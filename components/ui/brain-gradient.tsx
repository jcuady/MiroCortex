export const BrainGradient = ({ className }: { className?: string }) => (
    <svg
        viewBox="0 0 100 100"
        className={className}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
    >
        <path
            d="M50 0C22.3858 0 0 22.3858 0 50C0 77.6142 22.3858 100 50 100C77.6142 100 100 77.6142 100 50C100 22.3858 77.6142 0 50 0ZM50 90C27.9086 90 10 72.0914 10 50C10 27.9086 27.9086 10 50 10C72.0914 10 90 27.9086 90 50C90 72.0914 72.0914 90 50 90Z"
            fill="url(#paint0_linear)"
            fillOpacity="0.2"
        />
        <defs>
            <linearGradient
                id="paint0_linear"
                x1="50"
                y1="0"
                x2="50"
                y2="100"
                gradientUnits="userSpaceOnUse"
            >
                <stop stopColor="#2D9CDB" />
                <stop offset="1" stopColor="#2D9CDB" stopOpacity="0" />
            </linearGradient>
        </defs>
    </svg>
)

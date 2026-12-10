<script>
    import { page } from "$app/state";

    const links = [
        {
            text: "Home",
            to: "/",
            icon: `url('data:image/svg+xml,<svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M2.2174 9.80088H3.01747V15.4002C3.01747 16.2801 3.73754 17 4.61762 17H14.2185C15.0986 17 15.8187 16.2801 15.8187 15.4002V9.80088H16.6187C16.9388 9.80088 17.2348 9.6089 17.3548 9.30494C17.4748 9.00898 17.4108 8.66502 17.1788 8.43305L9.98611 1.23393C9.9121 1.15977 9.82418 1.10094 9.72739 1.0608C9.6306 1.02066 9.52685 1 9.42206 1C9.31728 1 9.21352 1.02066 9.11673 1.0608C9.01995 1.10094 8.93203 1.15977 8.85801 1.23393L1.64935 8.43305C1.41733 8.66502 1.35332 9.00898 1.47333 9.30494C1.59334 9.6009 1.88937 9.80088 2.2094 9.80088H2.2174ZM9.41806 2.92972L14.2185 7.72913V15.4002H4.61762V7.72913L9.41806 2.92972Z" fill="%2346464F"/></svg>')`,
        },
        {
            text: "Evidence",
            to: "/evidence",
            icon: `url('data:image/svg+xml,<svg width="20" height="18" viewBox="0 0 22 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 12V12V12V12V12V12V12V12V12V12V12V12V12V12V12V12V12V12M2 20C1.45 20 0.979167 19.8042 0.5875 19.4125C0.195833 19.0208 0 18.55 0 18V6C0 5.45 0.195833 4.97917 0.5875 4.5875C0.979167 4.19583 1.45 4 2 4H5.15L7 2H13V4H7.875L6.05 6H2V6V6V18V18V18H18V18V18V9H20V18C20 18.55 19.8042 19.0208 19.4125 19.4125C19.0208 19.8042 18.55 20 18 20H2V20M18 6V4H16V2H18V0H20V2H22V4H20V6H18V6M10 16.5C11.25 16.5 12.3125 16.0625 13.1875 15.1875C14.0625 14.3125 14.5 13.25 14.5 12C14.5 10.75 14.0625 9.6875 13.1875 8.8125C12.3125 7.9375 11.25 7.5 10 7.5C8.75 7.5 7.6875 7.9375 6.8125 8.8125C5.9375 9.6875 5.5 10.75 5.5 12C5.5 13.25 5.9375 14.3125 6.8125 15.1875C7.6875 16.0625 8.75 16.5 10 16.5V16.5M10 14.5C9.3 14.5 8.70833 14.2583 8.225 13.775C7.74167 13.2917 7.5 12.7 7.5 12C7.5 11.3 7.74167 10.7083 8.225 10.225C8.70833 9.74167 9.3 9.5 10 9.5C10.7 9.5 11.2917 9.74167 11.775 10.225C12.2583 10.7083 12.5 11.3 12.5 12C12.5 12.7 12.2583 13.2917 11.775 13.775C11.2917 14.2583 10.7 14.5 10 14.5V14.5" fill="%2346464F"/></svg>')`,
        },
        {
            text: "Profile",
            to: "/profile",
            icon: `url('data:image/svg+xml,<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8 8C6.9 8 5.95833 7.60833 5.175 6.825C4.39167 6.04167 4 5.1 4 4C4 2.9 4.39167 1.95833 5.175 1.175C5.95833 0.391667 6.9 0 8 0C9.1 0 10.0417 0.391667 10.825 1.175C11.6083 1.95833 12 2.9 12 4C12 5.1 11.6083 6.04167 10.825 6.825C10.0417 7.60833 9.1 8 8 8V8M0 16V13.2C0 12.6333 0.145833 12.1125 0.4375 11.6375C0.729167 11.1625 1.11667 10.8 1.6 10.55C2.63333 10.0333 3.68333 9.64583 4.75 9.3875C5.81667 9.12917 6.9 9 8 9C9.1 9 10.1833 9.12917 11.25 9.3875C12.3167 9.64583 13.3667 10.0333 14.4 10.55C14.8833 10.8 15.2708 11.1625 15.5625 11.6375C15.8542 12.1125 16 12.6333 16 13.2V16H0V16M2 14H14V13.2C14 13.0167 13.9542 12.85 13.8625 12.7C13.7708 12.55 13.65 12.4333 13.5 12.35C12.6 11.9 11.6917 11.5625 10.775 11.3375C9.85833 11.1125 8.93333 11 8 11C7.06667 11 6.14167 11.1125 5.225 11.3375C4.30833 11.5625 3.4 11.9 2.5 12.35C2.35 12.4333 2.22917 12.55 2.1375 12.7C2.04583 12.85 2 13.0167 2 13.2V14V14M8 6C8.55 6 9.02083 5.80417 9.4125 5.4125C9.80417 5.02083 10 4.55 10 4C10 3.45 9.80417 2.97917 9.4125 2.5875C9.02083 2.19583 8.55 2 8 2C7.45 2 6.97917 2.19583 6.5875 2.5875C6.19583 2.97917 6 3.45 6 4C6 4.55 6.19583 5.02083 6.5875 5.4125C6.97917 5.80417 7.45 6 8 6V6M8 4V4V4V4V4V4V4V4V4V4M8 14V14V14V14V14V14V14V14V14V14V14V14V14" fill="%2346464F"/></svg>')`,
        },
    ];
</script>

<nav>
    <ul>
        {#each links as link}
            <li>
                <a
                    href={link.to}
                    style:--icon={link.icon}
                    style:view-transition-name="nav-link-{link.text.toLowerCase()}"
                    aria-current={page.url.pathname === link.to ||
                    page.url.pathname.startsWith(`${link.to}/`)
                        ? "page"
                        : undefined}
                >
                    {link.text}
                </a>
            </li>
        {/each}
    </ul>
</nav>

<style>
    nav {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 1rem;
        display: flex;
        justify-content: center;

        ul {
            display: flex;
            justify-content: center;
            gap: var(--space-xs);
            list-style: none;
            padding: var(--space-sm) var(--space-xl);
            border-radius: 32px;
            background-color: var(--background-color-secondary);
            filter: var(--filter-shadow-card);
            width: 85%;
            max-width: 20rem;
            flex-wrap: wrap;

            @media (width > 24em) {
                width: 90%;
                gap: var(--space-sm);
            }

            li {
                a {
                    text-decoration: none;
                    color: light-dark(
                        var(--color-muted),
                        var(--color-background-accent)
                    );
                    padding: var(--space-xs) var(--space-lg);
                    border-radius: 12px;
                    font-size: 12px;
                    max-width: 4rem;
                    display: flex;
                    justify-content: end;
                    align-items: center;
                    flex-direction: column;
                    height: 100%;
                    position: relative;
                    isolation: isolate;
                    view-transition-class: nav-link;

                    &::before {
                        content: "";
                        width: 22px;
                        height: 20px;
                        background-color: currentColor;
                        mask: var(--icon) center / auto no-repeat;
                    }

                    &[aria-current="page"]::after {
                        content: "";
                        position: absolute;
                        inset: 0;
                        z-index: -1;
                        border-radius: inherit;
                        background-color: var(--background-color-primary);
                        filter: var(--filter-shadow-card-sm);
                        view-transition-name: nav-pill;
                    }
                }

                &:nth-of-type(3) a {
                    &::before {
                        transform: translateY(-1px);
                    }
                }
            }
        }
    }
</style>

import { alpha, Box, Link, Typography } from "@mui/material"
import { Mail } from "lucide-react";

import Quote from "../components/Quote";
import { PenSignature } from "../components/PenMarks";

// Lucide dropped brand logos, so this is drawn inline in the same stroke style as its icons
// (shapes from Lucide's former "linkedin" icon, ISC license).
const LinkedInIcon = ({ size }: { size: string }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect width="4" height="12" x="2" y="9" />
        <circle cx="4" cy="4" r="2" />
    </svg>
);

const CONTACT_ICON_SIZE = '1.1rem';

const contactLinks = [
    {
        label: 'LinkedIn',
        href: 'https://www.linkedin.com/in/luke-lind-a7197a1b4/',
        icon: <LinkedInIcon size={CONTACT_ICON_SIZE} />,
        external: true,
    },
    {
        label: 'Email',
        href: 'mailto:lucaslind7@gmail.com',
        icon: <Mail size={CONTACT_ICON_SIZE} aria-hidden="true" />,
        external: false,
    },
];

const Home = () => {

    const quoteRotation = [
        {
            text: 'We are afraid of losing what we have, whether it is our life or our possessions and property. But this fear evaporates when we understand that our life stories and the history of the world were written by the same hand.',
            author: 'Paulo Coelho'
        },
        {
            text: 'Living consciously is a state of being mentally active rather than passive. It is the ability to look at the world through fresh eyes. It is intelligence taking joy in its own function.',
            author: 'Fred Kofman'
        },
        {
            text: 'Writers are remembered for their best work, politicians for their worst mistakes, and businessmen are almost never remembered.',
            author: 'Nassim Taleb'
        },
        {
            text: 'I suspect they put Socrates to death because there is something terribly unattractive, alienating, and nonhuman in thinking with too much clarity.',
            author: 'Nassim Taleb'
        },
        {
            text: 'Unless we manipulate our surroundings, we have as little control over what and whom we think about as we do over the muscles of our hearts.',
            author: 'Nassim Taleb'
        },
        {
            text: 'For life to be really fun, what you fear should line up with what you desire.',
            author: 'Nassim Taleb'
        },
        {
            text: 'For the classics, philosophical insight was the product of a life of leisure; for us, a life of leisure can be the product of philosophical insight.',
            author: 'Nassim Taleb'
        }
    ];

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
            <Typography variant='body1' sx={{ m: '0 0 1rem 0' }}>
                Hi, I'm Luke - a founder and creative bridging form with function; work with play.
            </Typography>
            <Typography variant='body1' sx={{ m: '0 0 1rem 0' }}>
                I traded a sensible career path into corporate America to help solve a critical problem in the digital real estate space. We bootstrapped profitably to $1M ARR, raised venture funding, and have grown to over 20 employees since. 
            </Typography>
            <Typography variant='body1' sx={{ m: '0 0 1rem 0' }}>
                My parents have mostly recovered.
            </Typography>
            <Quote
                text={quoteRotation[0].text}
                author={quoteRotation[0].author}
            />
            <Typography variant='body1' sx={{ m: '0 0 1rem 0' }}>
                I thrive at the intersection of design and technology, and in my free time I enjoy reading, writing music, and taking long, slow walks in nature.
            </Typography>
            <Typography variant='body1' sx={{ m: '0 0 1rem 0' }}>
                I'm also deeply involved in the Atlanta startup community, and co-founded the Atlanta Founder Residency to foster community and support other founders. 
            </Typography>
            <Typography variant='body1' sx={{ m: '0 0 0.75rem 0' }}>
                I'd love to connect with you.
            </Typography>
            {/* Signed in the pen, like the other marks on the page */}
            <Box sx={{ m: '0.25rem 0 0.75rem 0' }}>
                <PenSignature />
            </Box>
            {/* Each icon sits in a round button with the menu's hover background. The negative
                margins pull the buttons' padding outward, so the icons line up with the text and
                the hover circle reaches past the left edge. */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '0.25rem', m: { xs: '0.5rem 0 5rem -0.5rem', md: '0.5rem 0 0.5rem -0.5rem' } }}>
                {contactLinks.map((link) => (
                    <Link
                        key={link.label}
                        href={link.href}
                        aria-label={link.label}
                        title={link.label}
                        {...(link.external && { target: '_blank', rel: 'noopener noreferrer' })}
                        sx={{
                            display: 'inline-flex',
                            p: '0.5rem',
                            borderRadius: '50%',
                            color: 'text.primary',
                            opacity: 0.6,
                            WebkitTapHighlightColor: 'transparent',
                            transition: 'opacity 0.2s ease, color 0.2s ease, background-color 0.3s ease',
                            '&:hover, &:focus-visible': {
                                opacity: 1,
                                color: 'primary.main',
                                // Same background as the menu items' hover
                                backgroundColor: (theme) => alpha(theme.palette.grey[theme.palette.mode === 'dark' ? 800 : 100], 0.75),
                            },
                        }}
                    >
                        {link.icon}
                    </Link>
                ))}
            </Box>
        </Box>
    )
}

export default Home;
import { useEffect, useRef } from "react";
import { Box, Typography } from "@mui/material";
import { addSprayEmitter } from "./sprayEmitters";

interface QuoteProps {
    text: string;
    author: string;
}

const Quote: React.FC<QuoteProps> = ({ text, author }) => {
    // The cursor spray streams out of the middle of the left border, all the time
    const quoteRef = useRef<HTMLQuoteElement>(null);
    useEffect(() => {
        if (!quoteRef.current) return;
        return addSprayEmitter(quoteRef.current);
    }, []);

    return (
        <Box
            ref={quoteRef}
            component='blockquote'
            sx={{
                display: 'flex',
                flexDirection: 'column',
                // 0.5rem of extra space above and below, to set the quote apart
                m: '0.5rem 0 1.5rem 0',
                // A single border down the left side, which darkens on hover
                borderLeft: '2px solid',
                borderColor: 'divider',
                pl: '1rem',
                transition: 'border-color 0.3s ease',
                '& .quote-mark': { transition: 'opacity 0.4s ease' },
                '&:hover': {
                    borderColor: (theme) => theme.palette.mode === 'dark' ? theme.palette.common.white : theme.palette.common.black,
                },
            }}
        >
            <Typography variant='body1' color='text.secondary'>
                <em>
                    {text}
                </em>
            </Typography>
            <Box sx={{ display: 'inline-flex', alignItems: 'center', m: '0.5rem 0 0 0' }}>
                <Typography sx={{ mr: '0.5rem' }} color='text.secondary'>
                    <strong>
                        -
                    </strong>
                </Typography>
                <Typography
                    variant='body2'
                    sx={{ fontWeight: 600 }}
                >
                    {author}
                </Typography>
            </Box>
        </Box>
    )
}

export default Quote;

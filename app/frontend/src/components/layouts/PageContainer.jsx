import { motion, useReducedMotion } from 'framer-motion';
import { pageVariants } from '../../animations/variants';
import { cn } from '../../utils/cn';

export default function PageContainer({ children, className }) {
    const reduceMotion = useReducedMotion();

    return (
        <motion.main
            className={cn('page-shell flex-1 py-8 sm:py-12', className)}
            variants={reduceMotion ? undefined : pageVariants}
            initial={reduceMotion ? false : 'initial'}
            animate={reduceMotion ? undefined : 'animate'}
            exit={reduceMotion ? undefined : 'exit'}
            transition={{ duration: 0.25 }}
        >
            {children}
        </motion.main>
    );
}
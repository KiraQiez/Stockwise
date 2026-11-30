import type { ComponentProps } from 'react';

export default function AppLogoIcon({
    className,
}: Pick<ComponentProps<'img'>, 'className'>) {
    return <img src="/favicon.svg" alt="" className={className} />;
}

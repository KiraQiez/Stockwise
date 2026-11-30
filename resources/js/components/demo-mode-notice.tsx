import AlertError from '@/components/alert-error';

export default function DemoModeNotice({ message }: { message: string }) {
    return <AlertError title="Demo mode" errors={[message]} />;
}

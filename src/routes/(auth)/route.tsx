import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { getSession } from "#/core/auth/get-session";
import { Logo } from "#/shared/components/layout/logo";

// Quem já tem sessão válida não deve ver login/registro/esqueci-senha de
// novo — manda direto para o dashboard.
export const Route = createFileRoute("/(auth)")({
	beforeLoad: async () => {
		const session = await getSession();
		if (session?.user) {
			throw redirect({ to: "/dashboard" });
		}
	},
	component: AuthLayout,
});

function AuthLayout() {
	return (
		<div className="flex min-h-screen">
			{/* Left side - Image */}
			<div className="hidden lg:flex items-center justify-center w-3/5 p-4 relative">
				<div className="relative w-full h-full rounded-xl overflow-hidden">
					<Image
						src="/assets/images/auth-image.jpg"
						alt="Authentication illustration"
						width={1920}
						height={1080}
						className="object-cover rounded-2xl h-full sm:max-h-[calc(100vh-2rem)]"
					/>
				</div>
			</div>

			<div className="flex items-center justify-center w-full lg:w-2/5 p-6">
				<div className="flex flex-col w-full max-w-md">
					<div className="mb-10">
						<Logo className="w-48" />
					</div>

					<div>
						<Outlet />
					</div>
				</div>
			</div>
		</div>
	);
}

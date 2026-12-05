import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  CreditCard,
  Shield,
  Home,
  TrendingUp,
  FileText,
  Users,
  Phone,
  Percent,
  Clock,
  CheckCircle,
  ArrowRight,
  Truck,
  Sparkles,
  FileSignature,
  Zap,
  Wrench,
  AirVent,
  Hammer,
  Paintbrush,
} from "lucide-react";

const Services = () => {
  const mainServices = [
    {
      icon: CreditCard,
      title: "Pay on Credit",
      description: "Pay your rent using Credit Card with zero additional charges and earn rewards",
      features: ["Zero Processing Fee", "Reward Points", "EMI Options", "Instant Processing"],
      badge: "Popular",
      color: "primary",
    },
    {
      icon: Shield,
      title: "Housing Protect",
      description: "Complete protection against cyber frauds and secure property transactions",
      features: ["Fraud Protection", "Secure Payments", "Legal Support", "24/7 Monitoring"],
      badge: "Secure",
      color: "green",
    },
    {
      icon: Home,
      title: "Zero Brokerage",
      description: "Direct access to property owners without any brokerage charges",
      features: ["Direct Contact", "No Hidden Charges", "Verified Owners", "Quick Process"],
      badge: "Free",
      color: "blue",
    },
    {
      icon: TrendingUp,
      title: "Price Trends",
      description: "Get detailed property rates and price trends analysis for informed decisions",
      features: ["Market Analysis", "Price History", "Future Predictions", "Comparative Data"],
      badge: "Insights",
      color: "purple",
    },
  ];

  const additionalServices = [
    {
      icon: FileText,
      title: "Legal Documentation",
      description: "Complete legal documentation and agreement preparation",
    },
    {
      icon: Users,
      title: "Tenant Verification",
      description: "Comprehensive background verification of tenants",
    },
    {
      icon: Phone,
      title: "24/7 Support",
      description: "Round-the-clock customer support for all your queries",
    },
    {
      icon: Percent,
      title: "Loan Assistance",
      description: "Home loan assistance with lowest interest rates",
    },
    {
      icon: Clock,
      title: "Quick Processing",
      description: "Fast property registration and documentation",
    },
    {
      icon: CheckCircle,
      title: "Property Inspection",
      description: "Professional property inspection and quality assurance",
    },
  ];

  // Curated to what a tenant/owner actually needs around a move — not the
  // whole "everything under the sun" list a bigger portal shows. Nothing
  // here is live yet, so every card is explicitly flagged Coming Soon
  // rather than wired to a real booking flow.
  const movingServices = [
    {
      icon: Truck,
      title: "Packers & Movers",
      description: "Book verified movers to shift your entire household to the new place",
    },
    {
      icon: Sparkles,
      title: "Move-in / Move-out Cleaning",
      description: "Full home deep cleaning before you move in or after you move out",
    },
    {
      icon: FileSignature,
      title: "Rental Agreement & Notary",
      description: "Legally drafted, notarized rental agreements delivered to your door",
    },
    {
      icon: Zap,
      title: "Electrician Services",
      description: "Wiring, switchboards and fixture installs sorted before you settle in",
    },
    {
      icon: Wrench,
      title: "Plumbing Services",
      description: "Leak fixes, tap and fitting installs for your new home",
    },
    {
      icon: AirVent,
      title: "AC Service & Installation",
      description: "Servicing, uninstalling and reinstalling your AC at the new address",
    },
    {
      icon: Hammer,
      title: "Carpentry Services",
      description: "Furniture assembly, repairs and fittings for a move-in ready home",
    },
    {
      icon: Paintbrush,
      title: "Home Painting",
      description: "Freshen up the walls before you move your things in",
    },
  ];

  return (
      <div className="min-h-screen">
        <Header />npm run dev

        {/* Our Services — core + additional in one place, no repeated section chrome */}
        <section className="py-12">
          <div className="container">
            <div className="text-center mb-8">
              <h2 className="text-2xl md:text-3xl font-bold mb-2">
                Our <span className="text-primary">Services</span>
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Our flagship services, front and center — plus everything else, one tap away
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
              {mainServices.map((service, index) => (
                  <Card key={index} className="hover:shadow-medium transition-all group">
                    <CardContent className="p-5 flex items-start gap-4">
                      <div className="w-11 h-11 shrink-0 bg-primary-lightest rounded-full flex items-center justify-center group-hover:bg-primary-lighter transition-colors">
                        <service.icon className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold">{service.title}</h3>
                          <Badge variant="secondary" className="text-xs">{service.badge}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{service.description}</p>
                      </div>
                    </CardContent>
                  </Card>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {additionalServices.map((service, index) => (
                  <div
                      key={index}
                      title={service.description}
                      className="flex flex-col items-center text-center gap-2 rounded-xl border bg-background p-3 hover:shadow-soft hover:border-primary/30 transition-all"
                  >
                    <div className="w-9 h-9 bg-primary-lightest rounded-full flex items-center justify-center">
                      <service.icon className="h-4 w-4 text-primary" />
                    </div>
                    <span className="text-xs font-medium leading-tight">{service.title}</span>
                  </div>
              ))}
            </div>
          </div>
        </section>

        {/* Moving & Move-In Services — compact pill cloud, not another wall of cards */}
        <section className="py-12 bg-muted/30">
          <div className="container">
            <div className="text-center mb-6">
              <Badge variant="outline" className="mb-3 border-primary/40 text-primary">
                <Clock className="h-3.5 w-3.5 mr-1.5" />
                Coming Soon
              </Badge>
              <h2 className="text-2xl md:text-3xl font-bold mb-2">
                Moving & <span className="text-primary">Move-In Services</span>
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Packers, cleaning, repairs and paperwork — so you don't have to look anywhere else
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-2.5 max-w-3xl mx-auto">
              {movingServices.map((service, index) => (
                  <span
                      key={index}
                      title={service.description}
                      className="inline-flex items-center gap-2 rounded-full border bg-background px-4 py-2 text-sm font-medium text-foreground/90 cursor-default"
                  >
                <service.icon className="h-4 w-4 text-primary" />
                    {service.title}
              </span>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-12 bg-gradient-hero">
          <div className="container text-center">
            <h2 className="text-2xl md:text-3xl font-bold mb-3">
              Ready to Get <span className="text-primary">Started?</span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-6">
              Join thousands of satisfied customers who found their perfect rental homes
            </p>
            <div className="flex flex-col md:flex-row gap-4 justify-center">
              <Button size="lg" className="bg-gradient-primary text-primary-foreground shadow-medium">
                Start Your Search
              </Button>
              <Button size="lg" variant="outline">
                Contact Support
              </Button>
            </div>
          </div>
        </section>

        <Footer />
      </div>
  );
};

export default Services;
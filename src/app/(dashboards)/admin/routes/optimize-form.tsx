"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { optimizeBusRoutes, type OptimizeBusRoutesOutput } from "@/ai/flows/optimize-bus-routes";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Loader2, Wand2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const formSchema = z.object({
  trafficPatterns: z.string().min(10, "Please provide more details on traffic patterns."),
  studentLocations: z.string().min(10, "Please provide more details on student locations."),
  currentRoutes: z.string().min(10, "Please provide more details on current routes."),
  optimizationPreferences: z.string().optional(),
});

export function OptimizeForm() {
  const [result, setResult] = useState<OptimizeBusRoutesOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      trafficPatterns: "Heavy traffic on Main St from 8-9 AM. Moderate congestion on 1st Ave during afternoons. School zone on Elm St is 15mph.",
      studentLocations: "10 students at Oak Ave & 3rd St. 5 students at Pine Ln & 5th St. 12 students near Central Park. 8 students in the West End residential area.",
      currentRoutes: "Route 1: Stop A (Oak Ave) -> Stop B (Pine Ln) -> Stop C (Central Park) -> School. Route 2: Stop D (West End) -> School.",
      optimizationPreferences: "Minimize travel time and reduce fuel consumption.",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await optimizeBusRoutes(values);
      setResult(response);
    } catch (e) {
      setError("An error occurred while optimizing routes. Please try again.");
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Route Optimization Input</CardTitle>
          <CardDescription>Provide the necessary data for the AI to generate optimized routes. Pre-filled with sample data.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="trafficPatterns"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Traffic Patterns</FormLabel>
                    <FormControl>
                      <Textarea placeholder="e.g., Heavy traffic on Main St from 8-9 AM..." {...field} rows={4}/>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="studentLocations"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Student Locations</FormLabel>
                    <FormControl>
                      <Textarea placeholder="e.g., 10 students at Oak Ave, 5 at Pine Ln..." {...field} rows={4}/>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="currentRoutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current Routes</FormLabel>
                    <FormControl>
                      <Textarea placeholder="e.g., Route 1: Stop A -> Stop B -> School..." {...field} rows={4}/>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="optimizationPreferences"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Optimization Preferences (Optional)</FormLabel>
                    <FormControl>
                      <Textarea {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={isLoading} className="bg-accent hover:bg-accent/90 text-accent-foreground">
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                Optimize Routes
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {isLoading && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-12 gap-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="text-muted-foreground">AI is thinking... please wait.</p>
          </CardContent>
        </Card>
      )}

      {error && (
        <Alert variant="destructive">
            <Siren className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {result && (
        <div className="grid gap-8 lg:grid-cols-2">
            <Card className="shadow-lg">
                <CardHeader>
                    <CardTitle>Suggested Routes</CardTitle>
                    <CardDescription>AI-powered route suggestions for better efficiency.</CardDescription>
                </CardHeader>
                <CardContent className="whitespace-pre-wrap font-mono text-sm bg-muted/50 p-4 rounded-lg">
                    {result.suggestedRoutes}
                </CardContent>
            </Card>
            <Card className="shadow-lg">
                <CardHeader>
                    <CardTitle>Reasoning</CardTitle>
                    <CardDescription>Explanation for the proposed changes.</CardDescription>
                </CardHeader>
                <CardContent className="whitespace-pre-wrap text-sm bg-muted/50 p-4 rounded-lg">
                    {result.reasoning}
                </CardContent>
            </Card>
        </div>
      )}
    </div>
  );
}

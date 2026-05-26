import { initStripe, useStripe } from '@stripe/stripe-react-native';
import Constants from 'expo-constants';
import { supabase } from './supabase';

const publishableKey = Constants.expoConfig?.extra?.stripePublishableKey ?? process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '';

export const STRIPE_PRODUCTS = {
  premium_monthly: {
    priceId: 'price_premium_monthly', // Replace with actual Stripe price IDs
    price: 9.99,
    interval: 'month' as const,
    label: 'Monthly',
  },
  premium_annual: {
    priceId: 'price_premium_annual',
    price: 79.99,
    interval: 'year' as const,
    label: 'Annual',
    savingsPercent: 33,
  },
};

export async function initializeStripe(): Promise<void> {
  await initStripe({
    publishableKey,
    merchantIdentifier: 'merchant.com.driveup.app',
    urlScheme: 'driveup',
  });
}

export async function createSubscription(
  userId: string,
  priceId: string,
): Promise<{ clientSecret: string; subscriptionId: string }> {
  const { data, error } = await supabase.functions.invoke('create-subscription', {
    body: { userId, priceId },
  });

  if (error) throw new Error('Failed to create subscription');
  return data;
}

export async function cancelSubscription(subscriptionId: string): Promise<void> {
  const { error } = await supabase.functions.invoke('cancel-subscription', {
    body: { subscriptionId },
  });
  if (error) throw new Error('Failed to cancel subscription');
}

export async function getSubscription(userId: string) {
  const { data } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .single();
  return data;
}

export function useSubscription() {
  const stripe = useStripe();

  const subscribe = async (userId: string, priceId: string) => {
    const { clientSecret } = await createSubscription(userId, priceId);

    const { error } = await stripe.confirmPayment(clientSecret, {
      paymentMethodType: 'Card',
    });

    if (error) throw new Error(error.message);
  };

  return { subscribe };
}

import {test,expect} from '@playwright/test';
const pass='DemoPass!123';
async function register(page,email){await page.goto('/register');await page.getByLabel('Name',{exact:true}).fill('QA Tester');await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(pass);await page.getByRole('button',{name:'Create account',exact:true}).click();await expect(page).toHaveURL(/dashboard/);}
async function logout(page){await page.getByRole('button',{name:'Sign out'}).click();await expect(page).toHaveURL(/\/$/);}
test('login validation, mask and exact four-attempt lockout persists across contexts',async({page,browser})=>{
 const email='lock-'+Date.now()+'@example.test';
 await register(page,email);await logout(page);await page.goto('/login');
 await expect(page.getByLabel('Password',{exact:true})).toHaveAttribute('type','password');
 await page.locator('#auth-submit').click();await expect(page.getByText('Email is required.')).toBeVisible();await expect(page.getByText('Password is required.')).toBeVisible();
 await page.getByLabel('Email',{exact:true}).fill(email);
 for(let i=1;i<=4;i++){await page.getByLabel('Password',{exact:true}).fill('incorrect');await page.locator('#auth-submit').click();await expect(page.locator('#auth-message')).toContainText(i<4?'Invalid email or password.':'Account temporarily locked');}
 const other=await browser.newContext();const tab=await other.newPage();await tab.goto('/login');await tab.getByLabel('Email',{exact:true}).fill(email);await tab.getByLabel('Password',{exact:true}).fill(pass);await tab.locator('#auth-submit').click();await expect(tab.locator('#auth-message')).toContainText('Account temporarily locked');await other.close();
});
test('search, category, cart, coupon, checkout, persisted history',async({page})=>{
 await register(page,'shop-'+Date.now()+'@example.test');await page.goto('/');
 await page.getByRole('searchbox',{name:'Search products'}).fill('WIRELESS');await expect(page.locator('.product')).toHaveCount(2);
 await page.getByRole('searchbox',{name:'Search products'}).fill('not-a-real-product');await expect(page.getByText('No products found')).toBeVisible();
 await page.getByRole('button',{name:'Clear filters'}).click();await page.getByRole('button',{name:'Home & Living',exact:true}).click();await expect(page.locator('.product')).toHaveCount(2);
 await page.locator('.product').filter({hasText:'Morning Ceramic Mug'}).getByRole('button',{name:'Add to Bag'}).click();
 await page.getByRole('button',{name:/Bag 1/}).click();await expect(page.getByRole('heading',{name:'Your Shopping Bag'})).toBeVisible();
 await page.getByRole('button',{name:'Increase quantity'}).click();await expect(page.getByLabel('Quantity')).toHaveText('2');
 await page.getByLabel('Coupon code').fill('SAVE10');await page.getByRole('button',{name:'Apply'}).click();await expect(page.getByRole('button',{name:'Remove SAVE10'})).toBeVisible();await expect(page.locator('.total-final')).toContainText('₹997');
 await page.getByRole('button',{name:'Checkout'}).click();await page.getByLabel('Delivery address').fill('Fictional QA address');await page.getByRole('button',{name:'Place demo order'}).click();await expect(page.getByRole('heading',{name:'Order history'})).toBeVisible();await expect(page.getByText('Morning Ceramic Mug × 2')).toBeVisible();
});

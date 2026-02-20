export interface CartItem {
  id: string
  name: string
  price: number
  image: string
  quantity: number
  link?: string
  imageId?: string
}

export interface Product {
  id: string
  name: string
  price: number
  image: string
  category: string
  description: string
}


export interface UploadedImage {
  id: string
  url: string
  file: File
}
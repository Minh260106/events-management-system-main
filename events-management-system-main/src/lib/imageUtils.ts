// Utility để generate ảnh cho các sự kiện dựa trên danh mục
export const getEventImageUrl = (category: string, eventName: string): string => {
    // Map danh mục sang các từ khóa cho Unsplash API
    const categoryImageMap: { [key: string]: string } = {
        'Âm nhạc': 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=500&h=300&fit=crop',
        'Thể thao': 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=500&h=300&fit=crop',
        'Ẩm thực': 'https://images.unsplash.com/photo-1555939594-58d7cb561a1a?w=500&h=300&fit=crop',
        'Công nghệ': 'https://images.unsplash.com/photo-1515592141207-6711e586e78e?w=500&h=300&fit=crop',
        'Nghệ thuật': 'https://images.unsplash.com/photo-1569399322018-476cb98667c2?w=500&h=300&fit=crop',
        'Du lịch': 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=500&h=300&fit=crop',
        'Sức khỏe': 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=500&h=300&fit=crop',
        'Giáo dục': 'https://images.unsplash.com/photo-1427504494785-405a6e719b98?w=500&h=300&fit=crop',
        'Khác': 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500&h=300&fit=crop'
    }

    return categoryImageMap[category] || categoryImageMap['Khác']
}

export const getRandomEventImage = (): string => {
    const eventImages = [
        'https://images.unsplash.com/photo-1511379938547-c1f69b13d835?w=500&h=300&fit=crop', // concert
        'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?w=500&h=300&fit=crop', // wedding
        'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=500&h=300&fit=crop', // festival
        'https://images.unsplash.com/photo-1540575467063-178c50c55e1e?w=500&h=300&fit=crop', // sports
        'https://images.unsplash.com/photo-1552664730-d307ca884978?w=500&h=300&fit=crop', // conference
    ]

    return eventImages[Math.floor(Math.random() * eventImages.length)]
}
